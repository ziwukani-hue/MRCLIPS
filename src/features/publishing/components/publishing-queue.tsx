
"use client";

import { useEffect, useState } from "react";

interface AvailableClip {
  id: string;
  title: string;
  duration: number;
}

interface PublishingJob {
  id: string;
  clip_id: string;
  platform: string;
  status: string;
  scheduled_at: string;
  published_at: string | null;
  error_message: string | null;
  clips: {
    title: string;
    duration: number;
  } | null;
}

interface PublishingQueueProps {
  clips: AvailableClip[];
}

type JobFilter = "all" | "scheduled" | "cancelled" | "failed" | "published";

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

export function PublishingQueue({ clips }: PublishingQueueProps) {
  const [jobs, setJobs] = useState<PublishingJob[]>([]);
  const [clipId, setClipId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [scheduling, setScheduling] = useState(false);
  const [cancellingId, setCancellingId] = useState("");
const [publishingId, setPublishingId] = useState("");
  const [filter, setFilter] = useState<JobFilter>("all");
  const [message, setMessage] = useState("");

  async function refreshJobs() {
    const response = await fetch("/api/publish-jobs", {
      cache: "no-store",
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not refresh publishing queue.");
    }

    setJobs(result.jobs ?? []);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadJobs() {
      try {
        const response = await fetch("/api/publish-jobs", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load publishing jobs.");
        }

        setJobs(result.jobs ?? []);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setMessage("Could not load your publishing queue.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadJobs();

    return () => controller.abort();
  }, []);

  async function scheduleClip(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!clipId || !scheduledAt) {
      setMessage("Select a clip and a publishing date.");
      return;
    }

    const selectedDate = new Date(scheduledAt);

    if (
      !Number.isFinite(selectedDate.getTime()) ||
      selectedDate.getTime() <= Date.now()
    ) {
      setMessage("Choose a future date and time.");
      return;
    }

    setScheduling(true);

    try {
      const response = await fetch("/api/publish-jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clipId,
          scheduledAt: selectedDate.toISOString(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not schedule clip.");
      }

      await refreshJobs();
      setClipId("");
      setScheduledAt("");
      setMessage("Clip added to your publishing queue.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setScheduling(false);
    }
  }

  async function cancelJob(jobId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this scheduled post?",
    );

    if (!confirmed) return;

    setCancellingId(jobId);
    setMessage("");

    try {
      const response = await fetch(`/api/publish-jobs/${jobId}`, {
        method: "DELETE",
      }); 

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not cancel scheduled post.");
      }

      await refreshJobs();
      setMessage("Scheduled post cancelled successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setCancellingId("");
    }
  }

  async function publishJob(jobId: string) {
    const confirmed = window.confirm(
      "Upload this clip to your connected YouTube channel as a private video?"
    );
    if (!confirmed) return;

    setPublishingId(jobId);
    setMessage("");

    try {
      const response = await fetch(`/api/publish-jobs/${jobId}/publish`, {
        method: "POST",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not upload this clip.");
      }

      await refreshJobs();
      setMessage(`Video uploaded privately. YouTube video ID: ${result.videoId}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "YouTube upload failed.");
      await refreshJobs().catch(() => undefined);
    } finally {
      setPublishingId("");
    }
  }


  const filteredJobs = jobs.filter((job) => {
    if (filter === "all") return true;
    if (filter === "published") return job.status === "published";
    return job.status === filter;
  });

  const filters: { value: JobFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "scheduled", label: "Scheduled" },
    { value: "published", label: "Published" },
    { value: "cancelled", label: "Cancelled" },
    { value: "failed", label: "Failed" },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Schedule a clip</h2>
        <p className="mt-1 text-sm text-muted">
          Choose one of your generated clips and set a future date and time.
        </p>

        {clips.length === 0 ? (
          <p className="mt-5 text-sm text-muted">
            You haven&apos;t generated any clips yet. Visit AI Clipper first.
          </p>
        ) : (
          <form onSubmit={scheduleClip} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="queue-clip"
                className="mb-2 block text-sm font-medium"
              >
                Select clip
              </label>

              <select
                id="queue-clip"
                value={clipId}
                onChange={(event) => setClipId(event.target.value)}
                required
                className="w-full rounded-xl border border-border bg-background p-3 text-sm"
              >
                <option value="">Choose a clip</option>
                {clips.map((clip) => (
                  <option key={clip.id} value={clip.id}>
                    {clip.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="queue-date"
                className="mb-2 block text-sm font-medium"
              >
                Publishing date and time
              </label>

              <input
                id="queue-date"
                type="datetime-local"
                value={scheduledAt}
                onChange={(event) => setScheduledAt(event.target.value)}
                required
                className="w-full rounded-xl border border-border bg-background p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={scheduling}
              className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-strong disabled:opacity-50"
            >
              {scheduling ? "Scheduling..." : "Add to publishing queue"}
            </button>
          </form>
        )}

        {message && (
          <p className="mt-4 text-sm text-muted" role="status">
            {message}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div>
          <h2 className="text-lg font-semibold">Publishing history</h2>
          <p className="mt-1 text-sm text-muted">
            View and filter your publishing jobs.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                filter === item.value
                  ? "bg-primary text-white"
                  : "border border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              {item.label}
              {" ("}
              {item.value === "all"
                ? jobs.length
                : jobs.filter((job) => job.status === item.value).length}
              {")"}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-muted">Loading publishing history...</p>
        ) : filteredJobs.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No posts found in this category.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-border bg-background p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">
                      {job.clips?.title || "Untitled clip"}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      YouTube · {formatDate(job.scheduled_at)}
                    </p>

                    {job.published_at && (
                      <p className="mt-1 text-xs text-muted">
                        Published: {formatDate(job.published_at)}
                      </p>
                    )}
                  </div>

                  <span className="rounded-lg bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    {job.status}
                  </span>
                </div>

                {job.error_message && (
                  <p className="mt-3 text-sm text-red-400">
                    {job.error_message}
                  </p>
                )}

               
{(job.status === "scheduled" || job.status === "failed") && (
  <button
    type="button"
    onClick={() => void publishJob(job.id)}
    disabled={Boolean(publishingId)}
    className="mt-4 mr-2 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
  >
    {publishingId === job.id ? "Uploading..." : "Publish privately"}
  </button>
)}

{job.status === "scheduled" && (
  <button
    type="button"
    onClick={() => void cancelJob(job.id)}
    disabled={cancellingId === job.id || Boolean(publishingId)}
    className="mt-4 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
  >
    {cancellingId === job.id ? "Cancelling..." : "Cancel post"}
  </button>
)}

              </div>
            ))}
          </div>
        )}
      </section>

    <p className="text-xs leading-5 text-muted">
  Videos uploaded from this page are sent to YouTube as private videos.
  Scheduled jobs do not publish automatically yet.
</p>
     
    </div>
  );
}
