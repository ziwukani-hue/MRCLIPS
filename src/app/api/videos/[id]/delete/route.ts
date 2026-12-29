import { NextResponse } from "next/server";
import { unlink } from "node:fs/promises";
import path from "node:path";

import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function resolveOwnedFile(
  storageRoot: string,
  userDirectory: string,
  storagePath: string,
  expectedDirectory: string,
): string | null {
  if (!storagePath || path.isAbsolute(storagePath)) {
    return null;
  }

  const filePath = path.resolve(storageRoot, storagePath);
  const relativePath = path.relative(userDirectory, filePath);

  if (
    !relativePath ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    return null;
  }

  if (path.dirname(filePath) !== expectedDirectory) {
    return null;
  }

  return filePath;
}

export async function DELETE(
  request: Request,
  context: RouteContext,
) {
  try {
    const user = await requireUser("/videos");
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Video ID is required." },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database connection is unavailable." },
        { status: 503 },
      );
    }

    const { data: video, error: videoError } = await supabase
      .from("videos")
      .select("id, user_id, storage_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (videoError || !video) {
      return NextResponse.json(
        { error: "Video not found." },
        { status: 404 },
      );
    }

    const { data: clips, error: clipsError } = await supabase
      .from("clips")
      .select("id, user_id, storage_path")
      .eq("source_video_id", id)
      .eq("user_id", user.id);

    if (clipsError) {
      console.error("Failed to retrieve associated clips:", clipsError);

      return NextResponse.json(
        { error: "Could not prepare video deletion." },
        { status: 500 },
      );
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const userDirectory = path.resolve(storageRoot, user.id);
    const clipsDirectory = path.resolve(userDirectory, "clips");

    const originalVideoPath = resolveOwnedFile(
      storageRoot,
      userDirectory,
      video.storage_path,
      userDirectory,
    );

    if (!originalVideoPath) {
      return NextResponse.json(
        { error: "Invalid video storage path." },
        { status: 400 },
      );
    }

    const clipPaths: string[] = [];

    for (const clip of clips ?? []) {
      const clipPath = resolveOwnedFile(
        storageRoot,
        userDirectory,
        clip.storage_path,
        clipsDirectory,
      );

      if (!clipPath) {
        return NextResponse.json(
          { error: "An associated clip has an invalid storage path." },
          { status: 400 },
        );
      }

      clipPaths.push(clipPath);
    }

    const { data: deletedVideo, error: deleteError } = await supabase
      .from("videos")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .single();

    if (deleteError || !deletedVideo) {
      console.error("Failed to delete video record:", deleteError);

      return NextResponse.json(
        { error: "Could not delete video." },
        { status: 500 },
      );
    }

    const filesToDelete = [
      ...new Set([originalVideoPath, ...clipPaths]),
    ];

    let cleanupComplete = true;

    for (const filePath of filesToDelete) {
      try {
        await unlink(filePath);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;

        if (code !== "ENOENT") {
          cleanupComplete = false;
          console.error("File cleanup failed:", filePath, error);
        }
      }
    }

    return NextResponse.json({
      success: true,
      cleanupComplete,
      message: cleanupComplete
        ? "Video and associated clips deleted successfully."
        : "Video deleted, but some local files could not be cleaned up.",
    });
  } catch (error) {
    console.error("Video deletion error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 },
    );
  }
}