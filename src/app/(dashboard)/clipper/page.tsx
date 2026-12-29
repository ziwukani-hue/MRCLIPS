import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ClipperWorkspace } from "@/features/clipping/components/clipper-workspace";
export const instant = false;
export default async function ClipperPage() {
  const user = await requireUser("/clipper");
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return <p>Database connection unavailable.</p>;
  }

  const { data: videos } = await supabase
    .from("videos")
    .select("id, original_name, duration, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          AI Clipper
        </h1>
        <p className="mt-1 text-muted">
          Turn long videos into engaging short clips using AI.
        </p>
      </div>

      <ClipperWorkspace videos={videos ?? []} />
    </div>
  );
}