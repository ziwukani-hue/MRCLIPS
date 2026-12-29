
"use client";

import { useRef, useState } from "react";

interface VideoInfo {
  id: string;
  originalName: string;
  duration: number;
  width: number;
  height: number;
  format: string;
  size: number;
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}
function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function VideoUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [video, setVideo] = useState<VideoInfo | null>(null);
  const [dragging, setDragging] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkMessage, setLinkMessage] = useState("");

  function detectVideoSource(url: string) {
    try {
      const parsed = new URL(url.trim());

      if (!["http:", "https:"].includes(parsed.protocol)) {
        return null;
      }

      const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

      if (["youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
        return "YouTube";
      }

      if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
        return "TikTok";
      }

      if (host === "instagram.com" || host.endsWith(".instagram.com")) {
        return "Instagram";
      }

      const extensions = [".mp4", ".mov", ".webm", ".mkv", ".mpeg", ".mpg"];

      if (extensions.some((ext) => parsed.pathname.toLowerCase().endsWith(ext))) {
        return "Direct video link";
      }

      return null;
    } catch {
      return null;
    }
  }  
function selectFile(selected: File | undefined) {
    if (!selected) return;

    if (selected.size > 2 * 1024 * 1024 * 1024) {
      setError("This video exceeds the 2 GB upload limit.");
      return;
    }
    setFile(selected);
    setVideo(null);
    setError("");
    setProgress(0);
  }

  async function uploadVideo() {
    if (!file || uploading) return;

    setUploading(true);
    setError("");
    setVideo(null);
    setProgress(0);

    const formData = new FormData();
    formData.append("video", file);

    try {
      const result = await new Promise<{
        success?: boolean;
        video?: VideoInfo;
        error?: string;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open("POST", "/api/videos");

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            setProgress(Math.round((event.loaded / event.total) * 100));
          }
        };

        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);

            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(data);
            } else {
              reject(new Error(data.error || "Upload failed."));
            }
          } catch {
            reject(new Error("The server returned an invalid response."));
          }
        };

        xhr.onerror = () => reject(new Error("Network error. Please try again."));
        xhr.send(formData);
      });

      if (!result.video) {
        throw new Error(result.error || "Video information was missing.");
      }

      setVideo(result.video);
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="mt-8 max-w-3xl space-y-6">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFile(event.dataTransfer.files[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-10 text-center transition ${
          dragging
            ? "border-primary bg-primary/10"
            : "border-border bg-surface"
        }`}
      >
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-3xl">
          <span aria-hidden="true">🎬</span>
        </div>

        <h2 className="text-xl font-bold">Upload your video</h2>
        <p className="mt-2 text-sm text-muted">
          Drag and drop your video here, or browse your computer.
        </p>
        <p className="mt-2 text-xs text-muted">
          MP4, MOV, WebM, MKV or MPEG · Maximum 2 GB
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/mpeg,.mp4,.mov,.webm,.mkv,.mpeg,.mpg"
          className="hidden"
          onChange={(event) => selectFile(event.target.files?.[0])}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-6 rounded-xl bg-primary px-6 py-3 font-semibold text-white transition hover:bg-primary-strong"
        >
          Browse videos
        </button>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold">Upload by Link</h2>
          <p className="mt-1 text-sm text-muted">
            Paste a video link from YouTube, TikTok, Instagram or a direct video URL.
          </p>
        </div>

        <input
          type="url"
          value={linkUrl}
          onChange={(event) => {
            setLinkUrl(event.target.value);
            setLinkMessage("");
          }}
          placeholder="Paste your video link here..."
          className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary"
        />

        <button
          type="button"
          onClick={() => {
            const source = detectVideoSource(linkUrl);

            if (!source) {
              setLinkMessage("Please enter a valid supported video link.");
              return;
            }

            setLinkMessage(
              `${source} link recognized. Import access will be checked next.`
            );
          }}
          className="w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-strong"
        >
          Check Video Link
        </button>

        {linkMessage && (
          <p role="status" className="text-sm text-muted">
            {linkMessage}
          </p>
        )}
      </div>
      {file && (
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{file.name}</p>
              <p className="mt-1 text-sm text-muted">
                {formatSize(file.size)}
              </p>
            </div>

            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                setFile(null);
                setVideo(null);
                setError("");
                setProgress(0);
              }}
              className="text-sm text-muted hover:text-foreground disabled:opacity-50"
            >
              Remove
            </button>
          </div>

          <button
            type="button"
            disabled={uploading}
            onClick={uploadVideo}
            className="mt-5 w-full rounded-xl bg-primary px-5 py-3 font-semibold text-white transition hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Uploading and analyzing..." : "Upload video"}
          </button>

          {(uploading || progress > 0) && (
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-muted">
                  {uploading ? "Upload progress" : "Upload complete"}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-500">
              {error}
            </p>
          )}

          {video && (
            <div className="mt-5 rounded-xl border border-border p-4">
              <p className="font-semibold text-green-600">
                Video uploaded successfully!
              </p>
              <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted">Duration</p>
                  <p className="font-semibold">
                    {formatDuration(video.duration)}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Resolution</p>
                  <p className="font-semibold">
                    {video.width} × {video.height}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Format</p>
                  <p className="font-semibold">{video.format}</p>
                </div>
                <div>
                  <p className="text-muted">File size</p>
                  <p className="font-semibold">{formatSize(video.size)}</p>
                </div>
              </div>
              <p className="mt-3 break-all text-xs text-muted">
                Video ID: {video.id}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
