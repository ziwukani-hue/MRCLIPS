
"use client";

import { useEffect, useState } from "react";

interface YouTubeChannel {
  id: string | null;
  title: string | null;
  thumbnailUrl: string | null;
  tokenExpiresAt: string | null;
}

interface YouTubeStatusResponse {
  connected: boolean;
  channel: YouTubeChannel | null;
  error?: string;
}

export function YouTubeStatus() {
  const [status, setStatus] =
    useState<YouTubeStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState(false);
const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState("");

  async function loadStatus() {
    try {
      const response = await fetch("/api/youtube/status", {
        cache: "no-store",
      });

      const result =
        (await response.json()) as YouTubeStatusResponse;

      if (!response.ok) {
        throw new Error(result.error || "Could not load status.");
      }

      setStatus(result);
    } catch {
      setStatus({
        connected: false,
        channel: null,
        error: "Unable to check YouTube connection.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  const controller = new AbortController();

  async function checkStatus() {
    try {
      const response = await fetch("/api/youtube/status", {
        cache: "no-store",
        signal: controller.signal,
      });

      const result =
        (await response.json()) as YouTubeStatusResponse;

      if (!response.ok) {
        throw new Error(result.error || "Could not load status.");
      }

      setStatus(result);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      setStatus({
        connected: false,
        channel: null,
        error: "Unable to check YouTube connection.",
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  void checkStatus();

  return () => controller.abort();
}, []);
function connectYouTube() {
  setConnecting(true);
  window.location.href = "/api/youtube/connect";
}
  async function disconnectYouTube() {
    if (!window.confirm("Disconnect your YouTube channel from MRCLIPS?")) {
      return;
    }

    setDisconnecting(true);
    setMessage("");

    try {
      const response = await fetch("/api/youtube/disconnect", {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Disconnect failed.");
      }

      await loadStatus();
      setMessage("YouTube channel disconnected successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not disconnect YouTube.",
      );
    } finally {
      setDisconnecting(false);
    }
  }

  const channel = status?.channel;

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-2xl">
            ▶
          </div>

          <div>
            <h2 className="text-lg font-semibold">YouTube</h2>
            <p className="text-sm text-muted">
              Connect your channel to manage video publishing.
            </p>
          </div>
        </div>

        <span className="w-fit rounded-full border border-border px-3 py-1 text-xs font-medium">
          {loading
            ? "Checking..."
            : status?.connected
              ? "Connected"
              : "Not connected"}
        </span>
      </div>

      <div className="mt-6 rounded-xl border border-border bg-background p-4">
        <h3 className="font-medium">YouTube channel connection</h3>

        {loading ? (
          <p className="mt-2 text-sm text-muted">
            Checking your connection...
          </p>
        ) : status?.error ? (
          <p className="mt-2 text-sm text-red-400">
            {status.error}
          </p>
        ) : status?.connected && channel ? (
          <div className="mt-3">
            <div className="flex items-center gap-3">
              {channel.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={channel.thumbnailUrl}
                  alt=""
                  className="h-12 w-12 rounded-full"
                />
              ) : null}

              <div>
                <p className="font-medium">
                  {channel.title || "YouTube channel"}
                </p>
                <p className="text-xs text-muted">
                  Channel connected
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={disconnectYouTube}
              disabled={disconnecting}
              className="mt-5 rounded-xl border border-red-500/30 px-5 py-3 text-sm font-semibold text-red-400 disabled:opacity-50"
            >
              {disconnecting ? "Disconnecting..." : "Disconnect YouTube"}
            </button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-muted">
              Your YouTube channel is not connected yet.
              Channel connection will be added in a future update.
            </p>

            <p className="mt-3 text-xs text-muted">
              Publishing will require your approval before a video
              is uploaded.
            </p>

          <button
  type="button"
  onClick={connectYouTube}
  disabled={connecting}
  className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
>
  {connecting ? "Connecting..." : "Connect YouTube"}
</button>
          </>
        )}

        {message ? (
          <p className="mt-4 text-sm text-muted" role="status">
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
