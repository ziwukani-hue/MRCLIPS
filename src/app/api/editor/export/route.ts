import { NextResponse } from "next/server";
import {
  mkdir,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { requireUser } from "@/features/auth/session";
import {
  generateClip,
  type ClipAspectRatio,
} from "@/features/clipping/generator";
import {
  generateSrt,
  type CaptionSegment,
} from "@/features/captions/srt";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedFormats: ClipAspectRatio[] = [
  "original",
  "portrait",
  "square",
  "landscape",
];

export async function POST(request: Request) {
  let generatedFilePath: string | null = null;
  let subtitleFilePath: string | null = null;

  try {
    const user = await requireUser("/editor");
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database connection is unavailable." },
        { status: 503 },
      );
    }

    const body = await request.json();

    const videoId = body.videoId;
    const title =
      typeof body.title === "string" ? body.title.trim() : "";
    const startTime = Number(body.startTime);
    const endTime = Number(body.endTime);
    const aspectRatio =
      body.aspectRatio === undefined ? "original" : body.aspectRatio;
    const captions = body.captions === true;

    if (
      typeof videoId !== "string" ||
      videoId.length > 100 ||
      !Number.isFinite(startTime) ||
      !Number.isFinite(endTime) ||
      startTime < 0 ||
      endTime <= startTime ||
      endTime - startTime > 60 ||
      !allowedFormats.includes(aspectRatio as ClipAspectRatio)
    ) {
      return NextResponse.json(
        { error: "Invalid video, trim settings or export format." },
        { status: 400 },
      );
    }

    const { data: video, error: videoError } = await supabase
      .from("videos")
      .select(
        "id, user_id, storage_path, duration, original_name, transcript, transcript_model",
      )
      .eq("id", videoId)
      .eq("user_id", user.id)
      .single();

    if (videoError || !video) {
      return NextResponse.json(
        { error: "Video not found." },
        { status: 404 },
      );
    }

    if (
      !Number.isFinite(video.duration) ||
      endTime > video.duration
    ) {
      return NextResponse.json(
        { error: "The selected section is outside the video." },
        { status: 400 },
      );
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const userStorageDirectory = path.resolve(
      storageRoot,
      user.id,
    );
    const videoPath = path.resolve(
      storageRoot,
      video.storage_path,
    );

    const relativeVideoPath = path.relative(
      userStorageDirectory,
      videoPath,
    );

    if (
      !relativeVideoPath ||
      relativeVideoPath.startsWith("..") ||
      path.isAbsolute(relativeVideoPath)
    ) {
      return NextResponse.json(
        { error: "Invalid video storage location." },
        { status: 403 },
      );
    }

    const videoInfo = await stat(videoPath).catch(() => null);

    if (!videoInfo?.isFile()) {
      return NextResponse.json(
        { error: "The original video file could not be found." },
        { status: 404 },
      );
    }

    const outputDirectory = path.join(
      userStorageDirectory,
      "clips",
    );

    await mkdir(outputDirectory, { recursive: true });

    let subtitlePath: string | undefined;

    if (captions) {
      if (
        video.transcript_model !== "base" ||
        !video.transcript ||
        typeof video.transcript !== "object" ||
        !Array.isArray(
          (video.transcript as { segments?: unknown }).segments,
        )
      ) {
        return NextResponse.json(
          {
            error:
              "No saved transcript was found. Analyze this video in AI Clipper first.",
          },
          { status: 400 },
        );
      }

      const transcript = video.transcript as {
        segments: CaptionSegment[];
      };

      const srt = generateSrt(
        transcript.segments,
        startTime,
        endTime,
      );

      if (!srt.trim()) {
        return NextResponse.json(
          { error: "No captions were found in the selected section." },
          { status: 400 },
        );
      }

      subtitleFilePath = path.join(
        outputDirectory,
        `${randomUUID()}.srt`,
      );

      await writeFile(subtitleFilePath, srt, "utf8");
      subtitlePath = subtitleFilePath;
    }

    const generated = await generateClip({
      videoPath,
      outputDirectory,
      startTime,
      endTime,
      aspectRatio: aspectRatio as ClipAspectRatio,
      subtitlePath,
    });

    generatedFilePath = generated.filePath;

    const storagePath = path.posix.join(
      user.id,
      "clips",
      generated.fileName,
    );

    const { data: clip, error: insertError } = await supabase
      .from("clips")
      .insert({
        user_id: user.id,
        source_video_id: video.id,
        title: title.slice(0, 120) || video.original_name,
        start_time: startTime,
        end_time: endTime,
        duration: generated.duration,
        storage_path: storagePath,
        score: null,
      })
      .select("id")
      .single();

    if (insertError || !clip) {
      throw new Error("Could not save the exported clip.");
    }

    generatedFilePath = null;

    return NextResponse.json({
      success: true,
      clip: {
        id: clip.id,
      },
      aspectRatio,
      captions,
    });
  } catch (error) {
    if (generatedFilePath) {
      await unlink(generatedFilePath).catch(() => undefined);
    }

    console.error("Editor export error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Clip export failed.",
      },
      { status: 500 },
    );
  } finally {
    if (subtitleFilePath) {
      await unlink(subtitleFilePath).catch(() => undefined);
    }
  }
}