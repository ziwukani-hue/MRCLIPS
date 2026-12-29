
import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";
import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MIME_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".mpeg": "video/mpeg",
  ".mpg": "video/mpeg",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("/editor");
    const { id } = await context.params;

    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database connection unavailable." },
        { status: 503 },
      );
    }

    const { data: video, error } = await supabase
      .from("videos")
      .select("id, storage_path, format")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !video) {
      return NextResponse.json(
        { error: "Video not found." },
        { status: 404 },
      );
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const userDirectory = path.resolve(storageRoot, user.id);
    const filePath = path.resolve(storageRoot, video.storage_path);
    const relativePath = path.relative(userDirectory, filePath);

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return NextResponse.json(
        { error: "Invalid video path." },
        { status: 403 },
      );
    }

    const fileInfo = await stat(filePath);

    if (!fileInfo.isFile()) {
      return NextResponse.json(
        { error: "Video file not found." },
        { status: 404 },
      );
    }

    const fileSize = fileInfo.size;
    const extension = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[extension] ?? "application/octet-stream";
    const range = request.headers.get("range");

    const headers = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
    };

    if (!range) {
      const stream = createReadStream(filePath);

      return new NextResponse(
        Readable.toWeb(stream) as ReadableStream,
        {
          status: 200,
          headers: {
            ...headers,
            "Content-Length": String(fileSize),
          },
        },
      );
    }

    const match = /^bytes=(\d*)-(\d*)$/.exec(range);

    if (!match || (!match[1] && !match[2])) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...headers,
          "Content-Range": `bytes */${fileSize}`,
        },
      });
    }

    let start: number;
    let end: number;

    if (!match[1]) {
      const suffixLength = Number(match[2]);

      if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            ...headers,
            "Content-Range": `bytes */${fileSize}`,
          },
        });
      }

      start = Math.max(fileSize - suffixLength, 0);
      end = fileSize - 1;
    } else {
      start = Number(match[1]);
      end = match[2] ? Number(match[2]) : fileSize - 1;
    }

    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      start >= fileSize ||
      end < start
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...headers,
          "Content-Range": `bytes */${fileSize}`,
        },
      });
    }

    end = Math.min(end, fileSize - 1);

    const chunkSize = end - start + 1;
    const stream = createReadStream(filePath, { start, end });

    return new NextResponse(
      Readable.toWeb(stream) as ReadableStream,
      {
        status: 206,
        headers: {
          ...headers,
          "Content-Length": String(chunkSize),
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        },
      },
    );
  } catch (error) {
    console.error("Original video preview error:", error);

    return NextResponse.json(
      { error: "Could not preview video." },
      { status: 500 },
    );
  }
}
