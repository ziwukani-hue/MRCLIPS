import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EditorWorkspace } from "@/features/editor/components/editor-workspace";

export const instant = false;

export default async function EditorPage() {
  const user = await requireUser("/editor");
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Video Editor</h1>
        <p className="mt-4 text-sm text-red-500">
          Database connection is unavailable. Please try again.
        </p>
      </div>
    );
  }

  const { data: videos, error } = await supabase
    .from("videos")
    .select("id, original_name, duration, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Video Editor</h1>
        <p className="mt-4 text-sm text-red-500">
          Could not load your videos. Please try again.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Video Editor</h1>
      <p className="mt-1 text-muted">
        Preview, trim and export your videos.
      </p>

      <div className="mt-6">
        <EditorWorkspace videos={videos ?? []} />
      </div>
    </div>
  );
}