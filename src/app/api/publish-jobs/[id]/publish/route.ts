import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";
import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { decryptToken, encryptToken } from "@/lib/security/token-encryption";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(
  _request: NextRequest,
  { params }: RouteContext,
) {
  await connection();

  let supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;

  try {
    const user = await requireUser("/queue");
    const { id } = await params;

    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return jsonError("Invalid publishing job.", 400);
    }

    supabase = await createSupabaseServerClient();

    if (!supabase) {
      return jsonError("Database connection unavailable.", 503);
    }

    const { data: job, error: jobError } = await supabase
      .from("publish_jobs")
      .select("id, clip_id, platform, status")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (jobError || !job) {
      return jsonError("Publishing job not found.", 404);
    }

    if (job.platform !== "youtube") {
      return jsonError("This publishing platform is not supported.", 400);
    }

    if (job.status !== "scheduled" && job.status !== "failed") {
      return jsonError("This publishing job cannot be uploaded.", 409);
    }

    const { data: clip, error: clipError } = await supabase
      .from("clips")
      .select("id, title, storage_path")
      .eq("id", job.clip_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (clipError || !clip) {
      return jsonError("Clip not found.", 404);
    }

    const { data: connectionData, error: connectionError } = await supabase
      .from("youtube_connections")
      .select(
        "channel_id, access_token_encrypted, refresh_token_encrypted, token_expires_at",
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (connectionError || !connectionData) {
      return jsonError("Connect your YouTube channel first.", 400);
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return jsonError("YouTube OAuth configuration is incomplete.", 503);
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const userDirectory = path.resolve(storageRoot, user.id);
    const filePath = path.resolve(storageRoot, clip.storage_path);
    const relativePath = path.relative(userDirectory, filePath);

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return jsonError("Invalid clip storage path.", 403);
    }

    const fileInfo = await stat(filePath);

    if (!fileInfo.isFile() || fileInfo.size === 0) {
      return jsonError("Clip file is unavailable.", 404);
    }

    if (fileInfo.size > 256 * 1024 * 1024) {
      return jsonError("Clip exceeds the 256 MB upload limit.", 413);
    }

    const claim = await supabase
      .from("publish_jobs")
      .update({
        status: "publishing",
        error_message: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("status", job.status)
      .select("id")
      .maybeSingle();

    if (claim.error || !claim.data) {
      return jsonError("This job is already being processed.", 409);
    }

    try {
      let accessToken = decryptToken(
        connectionData.access_token_encrypted,
      );

      const expiresAt = new Date(
        connectionData.token_expires_at,
      ).getTime();

      if (
        !Number.isFinite(expiresAt) ||
        expiresAt <= Date.now() + 60_000
      ) {
        const refreshToken = decryptToken(
          connectionData.refresh_token_encrypted,
        );

        const refreshResponse = await fetch(
          "https://oauth2.googleapis.com/token",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: clientSecret,
              refresh_token: refreshToken,
              grant_type: "refresh_token",
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(20_000),
          },
        );

        if (!refreshResponse.ok) {
          throw new Error("YouTube authorization expired. Reconnect your channel.");
        }

        const refreshed: unknown = await refreshResponse.json();

        if (
          typeof refreshed !== "object" ||
          refreshed === null ||
          !("access_token" in refreshed) ||
          typeof refreshed.access_token !== "string" ||
          !("expires_in" in refreshed) ||
          typeof refreshed.expires_in !== "number"
        ) {
          throw new Error("Invalid YouTube refresh response.");
        }

        accessToken = refreshed.access_token;

        const { error: tokenUpdateError } = await supabase
          .from("youtube_connections")
          .update({
            access_token_encrypted: encryptToken(accessToken),
            token_expires_at: new Date(
              Date.now() + refreshed.expires_in * 1000,
            ).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id);

        if (tokenUpdateError) {
          throw new Error("Could not update YouTube authorization.");
        }
      }

      const metadata = {
        snippet: {
          title: String(clip.title || "MRCLIPS video").slice(0, 100),
          description: "Created with MRCLIPS.",
          categoryId: "22",
        },
        status: {
          privacyStatus: "private",
        },
      };

      const startResponse = await fetch(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Type": "video/mp4",
            "X-Upload-Content-Length": String(fileInfo.size),
          },
          body: JSON.stringify(metadata),
          cache: "no-store",
          signal: AbortSignal.timeout(30_000),
        },
      );

      if (!startResponse.ok) {
        throw new Error("YouTube could not start the video upload.");
      }

      const uploadUrl = startResponse.headers.get("location");

      if (!uploadUrl) {
        throw new Error("YouTube did not provide an upload session.");
      }

      const parsedUploadUrl = new URL(uploadUrl);

      if (
        parsedUploadUrl.protocol !== "https:" ||
        parsedUploadUrl.hostname !== "www.googleapis.com"
      ) {
        throw new Error("Invalid YouTube upload session.");
      }

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "video/mp4",
          "Content-Length": String(fileInfo.size),
        },
        body: Readable.toWeb(
          createReadStream(filePath),
        ) as ReadableStream,
        cache: "no-store",
        signal: AbortSignal.timeout(10 * 60 * 1000),
        duplex: "half",
      } as RequestInit & { duplex: "half" });

      if (!uploadResponse.ok) {
        throw new Error("YouTube video upload failed.");
      }

      const uploaded: unknown = await uploadResponse.json();

      if (
        typeof uploaded !== "object" ||
        uploaded === null ||
        !("id" in uploaded) ||
        typeof uploaded.id !== "string"
      ) {
        throw new Error("YouTube did not confirm the uploaded video.");
      }

      const { error: updateError } = await supabase
        .from("publish_jobs")
        .update({
          status: "published",
          youtube_video_id: uploaded.id,
          published_at: new Date().toISOString(),
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("status", "publishing");

      if (updateError) {
        throw new Error("Video uploaded, but publishing history could not be updated.");
      }

      return NextResponse.json({
        success: true,
        videoId: uploaded.id,
        privacyStatus: "private",
      });
    } catch (uploadError) {
      const message =
        uploadError instanceof Error
          ? uploadError.message
          : "YouTube upload failed.";

      await supabase
        .from("publish_jobs")
        .update({
          status: "failed",
          error_message: message.slice(0, 500),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("status", "publishing");

      throw uploadError;
    }
  } catch (error) {
    console.error("YouTube publishing error:", error);

    return jsonError(
      error instanceof Error
        ? error.message
        : "Unable to publish video.",
      500,
    );
  }
}