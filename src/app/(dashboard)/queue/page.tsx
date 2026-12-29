import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PublishingQueue } from "@/features/publishing/components/publishing-queue";

export default async function QueuePage() {
  const user = await requireUser("/queue");
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return <p className="text-muted">Database connection unavailable.</p>;
  }

  const { data: clips, error } = await supabase
    .from("clips")
    .select("id, title, duration")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return <p className="text-red-400">Could not load your clips.</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          Publishing Queue
        </h1>
        <p className="mt-1 text-muted">
          Schedule and track your planned posts.
        </p>
      </div>

      <PublishingQueue clips={clips ?? []} />
    </div>
  );
}