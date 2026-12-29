
import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const instant = false;

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function formatSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function ProjectsPage() {
  const user = await requireUser("/projects");
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return <p className="text-muted">Database connection unavailable.</p>;
  }

  const { data: videos, error } = await supabase
    .from("videos")
    .select("id, original_name, duration, width, height, format, size_bytes, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return <p className="text-red-400">Could not load your projects.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">My Projects</h1>
          <p className="mt-1 text-muted">
            Manage your uploaded videos and clipping projects.
          </p>
        </div>

        <a
          href="/upload"
          className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
        >
          Upload Video
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted">Total videos</p>
          <p className="mt-2 text-2xl font-bold">{videos?.length ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted">Total video duration</p>
          <p className="mt-2 text-2xl font-bold">
            {formatDuration(
              (videos ?? []).reduce((total, video) => total + video.duration, 0),
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted">Storage used</p>
          <p className="mt-2 text-2xl font-bold">
            {formatSize(
              (videos ?? []).reduce((total, video) => total + Number(video.size_bytes), 0),
            )}
          </p>
        </div>
      </div>

      {!videos || videos.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <h2 className="text-lg font-semibold">No projects yet</h2>
          <p className="mt-2 text-sm text-muted">
            Upload your first video to start creating clips.
          </p>
          <a
            href="/upload"
            className="mt-5 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
          >
            Upload your first video
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map((video) => (
            <div
              key={video.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <div className="min-w-0">
                <h2 className="break-all font-semibold">{video.original_name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {formatDuration(video.duration)} · {video.width} × {video.height}
                  {" · "}
                  {formatSize(Number(video.size_bytes))}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Uploaded {new Date(video.created_at).toLocaleDateString()}
                </p>
              </div>

              <a
                href="/clipper"
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
              >
                Open AI Clipper
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
