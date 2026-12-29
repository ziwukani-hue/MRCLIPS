
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ClipDeleteButtonProps {
  clipId: string;
}

export function ClipDeleteButton({
  clipId,
}: ClipDeleteButtonProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to permanently delete this clip?")) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/clips/${clipId}/delete`,
        { method: "DELETE" },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not delete clip.");
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete clip.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="rounded-xl border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? "Deleting..." : "Delete Clip"}
      </button>

      {error && (
        <p className="mt-2 text-sm text-red-400">{error}</p>
      )}
    </div>
  );
}
