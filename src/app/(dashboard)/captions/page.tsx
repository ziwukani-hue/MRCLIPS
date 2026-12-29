
import { requireUser } from "@/features/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const instant = false;

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default async function CaptionsPage() {
  const user = await requireUser("/captions");
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return <p className="text-muted">Database connection unavailable.</p>;
  }

  const { data: videos, error } = await supabase
    .from("videos")
    .select("id, original_name, duration, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return <p className="text-red-400">Could not load your videos.</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Captions</h1>
        <p className="mt-1 text-muted">
          Prepare transcripts and subtitles from your uploaded videos.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-semibold">AI transcription</h2>
        <p className="mt-2 text-sm text-muted">
          MRCLIPS uses speech recognition to identify spoken words and their
          timestamps. Open a video in AI Clipper to run transcription.
        </p>
      </div>

      {!videos || videos.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <h2 className="font-semibold">No videos available</h2>
          <p className="mt-2 text-sm text-muted">
            Upload a video before preparing captions.
          </p>
          <a
            href="/upload"
            className="mt-5 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
          >
            Upload Video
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
                <h2 className="break-all font-semibold">
                  {video.original_name}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Duration: {formatDuration(video.duration)}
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
