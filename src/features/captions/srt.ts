export interface CaptionSegment {
  start: number;
  end: number;
  text: string;
}

function formatTimestamp(seconds: number): string {
  const milliseconds = Math.max(0, Math.round(seconds * 1000));

  const hours = Math.floor(milliseconds / 3_600_000);
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000);
  const secs = Math.floor((milliseconds % 60_000) / 1000);
  const ms = milliseconds % 1000;

  const pad = (value: number, length = 2) =>
    String(value).padStart(length, "0");

  return `${pad(hours)}:${pad(minutes)}:${pad(secs)},${pad(ms, 3)}`;
}

export function generateSrt(
  segments: CaptionSegment[],
  clipStart = 0,
  clipEnd = Number.POSITIVE_INFINITY,
): string {
  if (
    !Array.isArray(segments) ||
    !Number.isFinite(clipStart) ||
    clipStart < 0 ||
    clipEnd <= clipStart
  ) {
    throw new Error("Invalid caption settings.");
  }

  const captions = segments
    .filter(
      (segment) =>
        Number.isFinite(segment.start) &&
        Number.isFinite(segment.end) &&
        segment.end > segment.start &&
        typeof segment.text === "string" &&
        segment.text.trim().length > 0,
    )
    .map((segment) => {
      const start = Math.max(segment.start, clipStart);
      const end = Math.min(segment.end, clipEnd);

      return {
        start: start - clipStart,
        end: end - clipStart,
        text: segment.text.trim(),
      };
    })
    .filter((segment) => segment.end > segment.start);

  return captions
    .map(
      (caption, index) =>
        `${index + 1}\n${formatTimestamp(caption.start)} --> ${formatTimestamp(caption.end)}\n${caption.text}`,
    )
    .join("\n\n");
}