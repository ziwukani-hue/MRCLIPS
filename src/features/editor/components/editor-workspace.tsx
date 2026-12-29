
"use client";

import { useState } from "react";

type AspectRatio = "original" | "portrait" | "square" | "landscape";

interface EditorVideo {
  id: string;
  original_name: string;
  duration: number;
  created_at: string;
}

interface EditorWorkspaceProps {
  videos: EditorVideo[];
}

interface ExportResult {
  success?: boolean;
  error?: string;
  clip?: {
    id: string;
  };
}

const formats: {
  value: AspectRatio;
  label: string;
  dimensions: string;
  description: string;
}[] = [
  {
    value: "original",
    label: "Original",
    dimensions: "Keep source dimensions",
    description: "Preserve the original video shape.",
  },
  {
    value: "portrait",
    label: "Portrait 9:16",
    dimensions: "1080 × 1920",
    description: "Vertical video for Shorts and Reels.",
  },
  {
    value: "square",
    label: "Square 1:1",
    dimensions: "1080 × 1080",
    description: "Square social media format.",
  },
  {
    value: "landscape",
    label: "Landscape 16:9",
    dimensions: "1920 × 1080",
    description: "Widescreen video format.",
  },
];

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function EditorWorkspace({ videos }: EditorWorkspaceProps) {
  const [availableVideos, setAvailableVideos] = useState(videos);
  const [selectedVideoId, setSelectedVideoId] = useState(
    videos[0]?.id ?? "",
  );
  const [startTime, setStartTime] = useState("0");
  const [endTime, setEndTime] = useState(
    String(Math.min(videos[0]?.duration ?? 0, 60)),
  );
  const [clipTitle, setClipTitle] = useState("");
  const [aspectRatio, setAspectRatio] =
    useState<AspectRatio>("original");
  const [captions, setCaptions] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [exportedClipId, setExportedClipId] = useState("");

  const selectedVideo = availableVideos.find(
    (video) => video.id === selectedVideoId,
  );

  const start = Number(startTime);
  const end = Number(endTime);

  const validTimes =
    selectedVideo !== undefined &&
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    start >= 0 &&
    end > start &&
    end <= selectedVideo.duration &&
    end - start <= 60;

  function handleVideoChange(videoId: string) {
    const video = availableVideos.find((item) => item.id === videoId);

    setSelectedVideoId(videoId);
    setStartTime("0");
    setEndTime(String(Math.min(video?.duration ?? 0, 60)));
    setMessage("");
    setExportedClipId("");
  }

  function handleSeek() {
    const player = document.getElementById(
      "editor-video-preview",
    ) as HTMLVideoElement | null;

    if (player && Number.isFinite(start) && start < player.duration) {
      player.currentTime = start;
    }
  }

  async function handleExport() {
    if (!selectedVideo || !validTimes || exporting || deleting) return;

    setExporting(true);
    setMessage("");
    setExportedClipId("");

    try {
      const response = await fetch("/api/editor/export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          videoId: selectedVideo.id,
          title: clipTitle.trim() || selectedVideo.original_name,
          startTime: start,
          endTime: end,
          aspectRatio,
          captions,
        }),
      });

      const result = (await response.json()) as ExportResult;

      if (!response.ok || !result.success || !result.clip?.id) {
        throw new Error(result.error || "Clip export failed.");
      }

      setExportedClipId(result.clip.id);
      setMessage("Your clip was exported successfully!");
      setClipTitle("");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while exporting.",
      );
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteVideo() {
    if (!selectedVideo || exporting || deleting) return;

    const confirmed = window.confirm(
      `Delete "${selectedVideo.original_name}" and all clips generated from it? This cannot be undone.`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setMessage("");
    setExportedClipId("");

    try {
      const response = await fetch(
        `/api/videos/${encodeURIComponent(selectedVideo.id)}/delete`,
        { method: "DELETE" },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Video deletion failed.");
      }

      const remainingVideos = availableVideos.filter(
        (video) => video.id !== selectedVideo.id,
      );

      setAvailableVideos(remainingVideos);

      const nextVideo = remainingVideos[0];

      setSelectedVideoId(nextVideo?.id ?? "");
      setStartTime("0");
      setEndTime(String(Math.min(nextVideo?.duration ?? 0, 60)));
      setClipTitle("");
      setAspectRatio("original");
      setCaptions(false);

      setMessage(
        result.cleanupComplete === false
          ? "Video deleted, but some local files could not be cleaned up."
          : "Video and associated clips deleted successfully.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Video deletion failed.",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (availableVideos.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <h2 className="text-lg font-semibold">No videos available</h2>
        <p className="mt-2 text-sm text-muted">
          Upload a video before opening the editor.
        </p>
        <a
          href="/upload"
          className="mt-5 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
        >
          Upload Video
        </a>
        {message && (
          <p role="status" className="mt-4 text-sm text-muted">
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5">
        <label
          htmlFor="editor-video"
          className="mb-2 block text-sm font-semibold"
        >
          Select a video
        </label>

        <select
          id="editor-video"
          value={selectedVideoId}
          onChange={(event) => handleVideoChange(event.target.value)}
          disabled={exporting || deleting}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm"
        >
          {availableVideos.map((video) => (
            <option key={video.id} value={video.id}>
              {video.original_name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleDeleteVideo}
          disabled={!selectedVideo || exporting || deleting}
          className="mt-4 w-full rounded-xl border border-red-500/40 px-5 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleting ? "Deleting video..." : "Delete selected video"}
        </button>
      </section>

      {selectedVideo && (
        <>
          <section className="overflow-hidden rounded-2xl border border-border bg-card p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Video Preview</h2>
              <span className="text-xs text-muted">
                Duration: {formatTime(selectedVideo.duration)}
              </span>
            </div>

            <video
              id="editor-video-preview"
              key={selectedVideo.id}
              src={`/api/videos/${selectedVideo.id}/preview`}
              controls
              playsInline
              preload="metadata"
              className="aspect-video w-full rounded-xl bg-black"
            />

            <p className="mt-3 break-all text-sm text-muted">
              {selectedVideo.original_name}
            </p>
          </section>

          <section className="space-y-5 rounded-2xl border border-border bg-card p-5">
            <div>
              <h2 className="text-lg font-semibold">Trim Settings</h2>
              <p className="mt-1 text-sm text-muted">
                Choose the section you want to export. Maximum clip length:
                60 seconds.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="editor-start"
                  className="mb-2 block text-sm font-medium"
                >
                  Start time (seconds)
                </label>
                <input
                  id="editor-start"
                  type="number"
                  min="0"
                  max={selectedVideo.duration}
                  step="0.1"
                  value={startTime}
                  disabled={exporting || deleting}
                  onChange={(event) => setStartTime(event.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </div>

              <div>
                <label
                  htmlFor="editor-end"
                  className="mb-2 block text-sm font-medium"
                >
                  End time (seconds)
                </label>
                <input
                  id="editor-end"
                  type="number"
                  min="0"
                  max={selectedVideo.duration}
                  step="0.1"
                  value={endTime}
                  disabled={exporting || deleting}
                  onChange={(event) => setEndTime(event.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="editor-title"
                className="mb-2 block text-sm font-medium"
              >
                Clip title
              </label>
              <input
                id="editor-title"
                type="text"
                maxLength={120}
                value={clipTitle}
                disabled={exporting || deleting}
                onChange={(event) => setClipTitle(event.target.value)}
                placeholder="Give your clip a name"
                className="w-full rounded-xl border border-border bg-background px-4 py-3"
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Export Format</h3>

              <div className="grid gap-3 sm:grid-cols-2">
                {formats.map((format) => (
                  <button
                    key={format.value}
                    type="button"
                    onClick={() => setAspectRatio(format.value)}
                    disabled={exporting || deleting}
                    aria-pressed={aspectRatio === format.value}
                    className={`rounded-xl border p-4 text-left transition ${
                      aspectRatio === format.value
                        ? "border-primary bg-primary/10"
                        : "border-border bg-background hover:border-primary/50"
                    }`}
                  >
                    <span className="block font-semibold">
                      {format.label}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {format.dimensions}
                    </span>
                    <span className="mt-2 block text-xs text-muted">
                      {format.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold">Automatic Captions</h3>
                  <p className="mt-1 text-xs text-muted">
                    Burn Whisper-generated subtitles into your exported video.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={captions}
                  aria-label="Automatic captions"
                  disabled={exporting || deleting}
                  onClick={() => setCaptions((current) => !current)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                    captions ? "bg-primary" : "bg-muted"
                  } disabled:opacity-50`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                      captions ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>

              <p className="mt-3 text-xs font-medium">
                {captions
                  ? "Captions ON — subtitles will be included."
                  : "Captions OFF — original audio and video only."}
              </p>

              {captions && (
                <p className="mt-2 text-xs text-muted">
                  Analyze this video in AI Clipper first if it has not been
                  transcribed yet.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-background p-4">
              <p className="text-sm text-muted">Selected section</p>
              <p className="mt-1 text-xl font-bold">
                {validTimes
                  ? `${(end - start).toFixed(1)} seconds`
                  : "Invalid selection"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {validTimes
                  ? `${formatTime(start)} – ${formatTime(end)}`
                  : "Check your start and end times. The selection must be within the video and no longer than 60 seconds."}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSeek}
                disabled={!validTimes || exporting || deleting}
                className="rounded-xl border border-border px-5 py-3 text-sm font-semibold transition disabled:opacity-50"
              >
                Preview Start Point
              </button>

              <button
                type="button"
                onClick={handleExport}
                disabled={!validTimes || exporting || deleting}
                className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
              >
                {exporting ? "Exporting..." : "Export Clip"}
              </button>
            </div>

            {message && (
              <div
                role="status"
                className="rounded-xl border border-border bg-background p-4 text-sm"
              >
                {message}
                {exportedClipId && (
                  <p className="mt-3">
                    <a
                      href="/clips"
                      className="font-semibold text-primary underline"
                    >
                      View My Clips
                    </a>
                  </p>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {!selectedVideo && message && (
        <p role="status" className="text-sm text-muted">
          {message}
        </p>
      )}
    </div>
  );
}
