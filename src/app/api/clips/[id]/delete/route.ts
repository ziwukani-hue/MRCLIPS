
import { NextResponse } from "next/server";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser("/clips");
    const { id } = await context.params;

    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database connection unavailable." },
        { status: 503 },
      );
    }

    const { data: clip, error: fetchError } = await supabase
      .from("clips")
      .select("id, user_id, storage_path")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !clip) {
      return NextResponse.json(
        { error: "Clip not found." },
        { status: 404 },
      );
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const userDirectory = path.resolve(storageRoot, user.id);
    const filePath = path.resolve(storageRoot, clip.storage_path);
    const relativePath = path.relative(userDirectory, filePath);

    if (
      clip.user_id !== user.id ||
      relativePath.startsWith("..") ||
      path.isAbsolute(relativePath) ||
      !relativePath.startsWith(`clips${path.sep}`)
    ) {
      return NextResponse.json(
        { error: "Invalid clip storage path." },
        { status: 403 },
      );
    }

    const { error: deleteError } = await supabase
      .from("clips")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      throw new Error("Could not delete clip record.");
    }

    await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") {
        console.error("Could not remove clip file:", error);
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Clip deletion error:", error);

    return NextResponse.json(
      { error: "Could not delete clip." },
      { status: 500 },
    );
  }
}
