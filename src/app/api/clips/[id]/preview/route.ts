import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";
import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("/clipper");
    const { id } = await context.params;

    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database connection unavailable." },
        { status: 503 },
      );
    }

    const { data: clip, error } = await supabase
      .from("clips")
      .select("id, storage_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !clip) {
      return NextResponse.json(
        { error: "Clip not found." },
        { status: 404 },
      );
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const userStorageDirectory = path.resolve(storageRoot, user.id);
    const filePath = path.resolve(storageRoot, clip.storage_path);
    const relativePath = path.relative(userStorageDirectory, filePath);

    if (
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath)
    ) {
      return NextResponse.json(
        { error: "Invalid clip path." },
        { status: 403 },
      );
    }

    const fileInfo = await stat(filePath);

    if (!fileInfo.isFile()) {
      return NextResponse.json(
        { error: "Clip file not found." },
        { status: 404 },
      );
    }

    const fileStream = createReadStream(filePath);
    const webStream = Readable.toWeb(fileStream);

    return new NextResponse(webStream as ReadableStream, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(fileInfo.size),
        "Content-Disposition": `inline; filename="${clip.id}.mp4"`,
        "Accept-Ranges": "none",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Clip preview error:", error);

    return NextResponse.json(
      { error: "Could not preview clip." },
      { status: 500 },
    );
  }
}