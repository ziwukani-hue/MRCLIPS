
"use client";

import { useState } from "react";

interface Video {
  id: string;
  original_name: string;
  duration: number;
  created_at: string;
}

interface Moment {
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
  score: number;
  reason: string;
}

interface GeneratedClip {
  id: string;
  title: string;
  duration: number;
}

interface Props {
  videos: Video[];
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export function ClipperWorkspace({ videos }: Props) {
  const [availableVideos, setAvailableVideos] = useState(videos);
  const [videoId, setVideoId] = useState("");
  const [moments, setMoments] = useState<Moment[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [clips, setClips] = useState<GeneratedClip[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function detectHighlights() {
    if (!videoId || detecting || generating || deleting) return;

    setDetecting(true);
    setError("");
    setMessage("");
    setMoments([]);
    setSelected([]);
    setClips([]);

    try {
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ videoId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Detection failed.");
      }

      setMoments(data.moments ?? []);
      setSelected(
        (data.moments ?? [])
          .slice(0, 5)
          .map((_moment: Moment, index: number) => index),
      );

      setMessage(
        `Detection complete! Found ${data.totalMoments} potential highlights.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Detection failed.",
      );
    } finally {
      setDetecting(false);
    }
  }

  function toggleMoment(index: number) {
    setSelected((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    );
  }

  async function generateClips() {
    if (
      selected.length === 0 ||
      selected.length > 5 ||
      generating ||
      deleting
    ) {
      return;
    }

    setGenerating(true);
    setError("");
    setMessage("");
    setClips([]);

    try {
      const response = await fetch("/api/clips/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          videoId,
          moments: selected.map((index) => moments[index]),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Clip generation failed.");
      }

      setClips(data.clips ?? []);
      setMessage(
        `Successfully generated ${data.totalClips} clips!`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Clip generation failed.",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function deleteSelectedVideo() {
    const video = availableVideos.find((item) => item.id === videoId);

    if (!video || detecting || generating || deleting) return;

    const confirmed = window.confirm(
      `Delete "${video.original_name}" and all clips generated from it? This cannot be undone.`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/videos/${encodeURIComponent(video.id)}/delete`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Video deletion failed.");
      }

      setAvailableVideos((current) =>
        current.filter((item) => item.id !== video.id),
      );

      setVideoId("");
      setMoments([]);
      setSelected([]);
      setClips([]);

      setMessage(
        data.cleanupComplete === false
          ? "Video deleted, but some local files could not be cleaned up."
          : "Video and associated clips deleted successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Video deletion failed.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="max-w-4xl space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold">Choose your video</h2>

        <p className="mt-1 text-sm text-muted">
          Select an uploaded video to discover its best moments.
        </p>

        {availableVideos.length === 0 ? (
          <div className="mt-5 rounded-xl border border-border p-5 text-center">
            <p className="font-semibold">No uploaded videos yet.</p>
            <p className="mt-2 text-sm text-muted">
              Upload a video before using AI Clipper.
            </p>
            <a
              href="/upload"
              className="mt-4 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-white"
            >
              Upload a video
            </a>
          </div>
        ) : (
          <>
            <select
              value={videoId}
              onChange={(event) => {
                setVideoId(event.target.value);
                setMoments([]);
                setSelected([]);
                setClips([]);
                setError("");
                setMessage("");
              }}
              disabled={detecting || generating || deleting}
              className="mt-5 w-full rounded-xl border border-border bg-background p-3"
            >
              <option value="">Select a video...</option>

              {availableVideos.map((video) => (
                <option key={video.id} value={video.id}>
                  {video.original_name} ({formatTime(video.duration)})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!videoId || detecting || generating || deleting}
              onClick={detectHighlights}
              className="mt-4 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              {detecting
                ? "AI is analyzing your video..."
                : "Detect highlights"}
            </button>

            <button
              type="button"
              disabled={!videoId || detecting || generating || deleting}
              onClick={deleteSelectedVideo}
              className="mt-3 w-full rounded-xl border border-red-500/40 px-5 py-3 font-semibold text-red-500 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleting ? "Deleting video..." : "Delete selected video"}
            </button>
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500"
        >
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-600">
          {message}
        </div>
      )}

      {moments.length > 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Detected highlights</h2>
            <p className="mt-1 text-sm text-muted">
              Select up to 5 moments to turn into MP4 clips.
            </p>
          </div>

          {moments.map((moment, index) => {
            const checked = selected.includes(index);

            return (
              <label
                key={`${moment.startTime}-${index}`}
                className={`block cursor-pointer rounded-2xl border p-5 transition ${
                  checked
                    ? "border-primary bg-primary/5"
                    : "border-border bg-surface"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && selected.length >= 5}
                    onChange={() => toggleMoment(index)}
                    className="mt-1 size-4 accent-primary"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        Highlight {index + 1}
                      </span>

                      <span className="rounded-lg bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        Score: {moment.score}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-6">
                      {moment.title}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                      <span>
                        Start: {formatTime(moment.startTime)}
                      </span>
                      <span>
                        End: {formatTime(moment.endTime)}
                      </span>
                      <span>
                        Duration: {formatTime(moment.duration)}
                      </span>
                    </div>
                  </div>
                </div>
              </label>
            );
          })}

          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="font-semibold">
              {selected.length} of 5 clips selected
            </p>

            <button
              type="button"
              disabled={
                selected.length === 0 ||
                selected.length > 5 ||
                generating || deleting
              }
              onClick={generateClips}
              className="mt-4 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating
                ? "Generating MP4 clips..."
                : "Generate selected clips"}
            </button>
          </div>
        </div>
      )}

      {clips.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-xl font-bold">Generated clips</h2>

          <div className="mt-4 space-y-3">
            {clips.map((clip, index) => (
              <div
                key={clip.id}
                className="rounded-xl border border-border p-4"
              >
                <p className="font-semibold">
                  Clip {index + 1}: {clip.title}
                </p>

                <p className="mt-1 text-sm text-muted">
                  Duration: {formatTime(clip.duration)}
                </p>

                <a
                  href={`/api/clips/${clip.id}/download`}
                  className="mt-3 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-strong"
                >
                  Download MP4
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
