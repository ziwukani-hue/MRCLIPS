
import { randomUUID } from "node:crypto";
import { mkdir, unlink } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import Busboy from "busboy";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  ".mp4", ".mov", ".webm", ".mkv", ".mpeg", ".mpg",
]);

function inspectVideo(filePath: string): Promise<{
  duration: number;
  width: number;
  height: number;
  format: string;
}> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffprobe",
      [
        "-v", "error",
        "-show_entries",
        "format=duration,format_name:stream=codec_type,width,height",
        "-of", "json",
        filePath,
      ],
      { windowsHide: true },
    );

    let output = "";
    let errorOutput = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");

    child.stdout.on("data", (chunk: string) => {
      output += chunk;
    });

    child.stderr.on("data", (chunk: string) => {
      errorOutput += chunk;
    });

    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error("Video inspection timed out."));
    }, 15000);

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    child.on("close", (code) => {
      clearTimeout(timeout);

      if (code !== 0) {
        reject(new Error(errorOutput || "FFprobe could not read this video."));
        return;
      }

      try {
        const data = JSON.parse(output);
        const stream = data.streams?.find(
          (item: { codec_type?: string }) => item.codec_type === "video",
        );

        const duration = Number(data.format?.duration);
        const width = Number(stream?.width);
        const height = Number(stream?.height);

        if (
          !Number.isFinite(duration) ||
          duration <= 0 ||
          !Number.isFinite(width) ||
          !Number.isFinite(height)
        ) {
          throw new Error("Invalid video.");
        }

        resolve({
          duration,
          width,
          height,
          format: data.format?.format_name ?? "unknown",
        });
      } catch {
        reject(new Error("Could not read valid video information."));
      }
    });
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before uploading a video." },
      { status: 401 },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_FILE_SIZE + 1024 * 1024
  ) {
    return NextResponse.json(
      { error: "Upload exceeds the 2 GB limit." },
      { status: 413 },
    );
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Database connection is not configured." },
      { status: 503 },
    );
  }

  if (!request.body) {
    return NextResponse.json(
      { error: "No upload data received." },
      { status: 400 },
    );
  }

  const videoId = randomUUID();
  const userDirectory = path.join(process.cwd(), "storage", user.id);

  let filePath: string | null = null;
  let originalName = "";
  let uploadedSize = 0;
  let fileSeen = false;
  let uploadError: Error | null = null;
  let fileWrite: Promise<void> | null = null;

  try {
    await mkdir(userDirectory, { recursive: true });

    const parser = Busboy({
      headers: Object.fromEntries(request.headers.entries()),
      limits: {
        files: 1,
        fileSize: MAX_FILE_SIZE,
      },
    });

    parser.on("file", (fieldName, file, info) => {
      if (fieldName !== "video") {
        file.resume();
        return;
      }

      fileSeen = true;
      originalName = info.filename ?? "uploaded-video";

      const extension = path.extname(originalName).toLowerCase();

      if (!ALLOWED_EXTENSIONS.has(extension)) {
        uploadError = new Error(
          "Supported formats: MP4, MOV, WebM, MKV and MPEG.",
        );
        file.resume();
        return;
      }

      filePath = path.join(
        userDirectory,
        `${videoId}${extension}`,
      );

      file.on("limit", () => {
        uploadError = new Error("Video exceeds the 2 GB limit.");
      });

      const output = createWriteStream(filePath, { flags: "wx" });

      fileWrite = pipeline(file, output)
        .then(() => {
          uploadedSize = output.bytesWritten;
        })
        .catch((error: unknown) => {
          uploadError = error instanceof Error
            ? error
            : new Error("Could not save uploaded video.");
        });
    });

    parser.on("filesLimit", () => {
      uploadError = new Error("Only one video can be uploaded at a time.");
    });

    await pipeline(
      Readable.fromWeb(
        request.body as import("node:stream/web").ReadableStream,
      ),
      parser,
    );

    if (fileWrite) {
      await fileWrite;
    }

    if (uploadError) {
      throw uploadError;
    }

    if (!fileSeen || !filePath || uploadedSize === 0) {
      throw new Error("Please select a valid video file.");
    }

    const metadata = await inspectVideo(filePath);
    const extension = path.extname(originalName).toLowerCase();

    const { error: databaseError } = await supabase
      .from("videos")
      .insert({
        id: videoId,
        user_id: user.id,
        original_name: originalName,
        storage_path: path.posix.join(
          user.id,
          `${videoId}${extension}`,
        ),
        duration: metadata.duration,
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size_bytes: uploadedSize,
      });

   if (databaseError) {
  console.error("MRCLIPS Supabase insert error:", databaseError);
  throw new Error(
    `Database error: ${databaseError.message} (Code: ${databaseError.code})`,
  );
}

    return NextResponse.json({
      success: true,
      video: {
        id: videoId,
        originalName,
        duration: metadata.duration,
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: uploadedSize,
      },
    });
  } catch (error) {
    if (filePath) {
      await unlink(filePath).catch(() => undefined);
    }

    const message =
      error instanceof Error ? error.message : "Video upload failed.";

    const status = message.includes("2 GB") ? 413 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in." },
      { status: 401 },
    );
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Database connection unavailable." },
      { status: 503 },
    );
  }

  const { data: videos, error } = await supabase
    .from("videos")
    .select(
      "id, original_name, duration, width, height, format, size_bytes, created_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("MRCLIPS video list error:", error);

    return NextResponse.json(
      { error: "Could not load your videos." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    success: true,
    videos: videos ?? [],
  });
}