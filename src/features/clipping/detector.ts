
export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface DetectedMoment {
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
  score: number;
  reason: string;
}

const MIN_CLIP_DURATION = 20;
const MAX_CLIP_DURATION = 60;
const TARGET_CLIP_DURATION = 40;
const MAX_CLIPS = 10;

const HOOK_PHRASES = [
  "the truth is",
  "here's why",
  "here is why",
  "what happened",
  "you won't believe",
  "the biggest mistake",
  "the secret",
  "the problem is",
  "this is important",
  "the reason why",
  "imagine if",
  "the surprising thing",
  "what if",
  "let me explain",
  "here's the thing",
  "here is the thing",
  "the most important",
  "the difference is",
];

const IMPACT_WORDS = [
  "amazing",
  "incredible",
  "important",
  "secret",
  "mistake",
  "surprising",
  "powerful",
  "impossible",
  "actually",
  "shocking",
  "unexpected",
  "discovered",
  "realized",
  "finally",
  "success",
  "failure",
];

const STORY_PHRASES = [
  "one day",
  "at first",
  "then suddenly",
  "the moment",
  "after that",
  "because of this",
  "what I learned",
  "the result",
  "in the end",
  "for example",
];

function countMatches(text: string, phrases: string[]): number {
  return phrases.reduce(
    (total, phrase) =>
      total + (text.includes(phrase) ? 1 : 0),
    0,
  );
}

function createTitle(text: string): string {
  const cleaned = text
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:]+|[\s,;:]+$/g, "")
    .trim();

  if (cleaned.length <= 65) return cleaned;

  const sentenceEnd = cleaned.slice(0, 65).lastIndexOf(".");

  if (sentenceEnd > 25) {
    return cleaned.slice(0, sentenceEnd + 1);
  }

  const lastSpace = cleaned.slice(0, 62).lastIndexOf(" ");

  return `${cleaned.slice(0, lastSpace > 0 ? lastSpace : 62)}...`;
}

function scoreMoment(
  text: string,
  segments: TranscriptSegment[],
): { score: number; reason: string } {
  const lower = text.toLowerCase();

  let score = 0;
  const reasons: string[] = [];

  const hooks = countMatches(lower, HOOK_PHRASES);

  if (hooks > 0) {
    score += Math.min(hooks * 12, 24);
    reasons.push("Strong opening hook");
  }

  const questions = (text.match(/\?/g) ?? []).length;

  if (questions > 0) {
    score += Math.min(questions * 5, 10);
    reasons.push("Engaging questions");
  }

  const exclamations = (text.match(/!/g) ?? []).length;

  if (exclamations > 0) {
    score += Math.min(exclamations * 3, 6);
    reasons.push("Expressive delivery");
  }

  const impact = countMatches(lower, IMPACT_WORDS);

  if (impact > 0) {
    score += Math.min(impact * 4, 16);
    reasons.push("Strong emphasis");
  }

  const storytelling = countMatches(lower, STORY_PHRASES);

  if (storytelling > 0) {
    score += Math.min(storytelling * 8, 16);
    reasons.push("Storytelling structure");
  }

  const words = text.trim().split(/\s+/).length;

  if (words >= 45 && words <= 180) {
    score += 12;
    reasons.push("Good amount of spoken content");
  } else if (words > 180) {
    score += 6;
  }

  const lastText = segments[segments.length - 1]?.text.trim() ?? "";

  if (/[.!?]["')\]]?$/.test(lastText)) {
    score += 10;
    reasons.push("Ends at a sentence boundary");
  }

  const averageSegmentLength =
    segments.reduce(
      (total, segment) => total + segment.text.length,
      0,
    ) / Math.max(segments.length, 1);

  if (averageSegmentLength > 15) {
    score += 4;
  }

  return {
    score: Math.min(score, 100),
    reason: reasons.length
      ? reasons.slice(0, 3).join(", ") + "."
      : "Balanced transcript content.",
  };
}

export function detectMoments(
  segments: TranscriptSegment[],
): DetectedMoment[] {
  const validSegments = segments
    .filter(
      (segment) =>
        Number.isFinite(segment.start) &&
        Number.isFinite(segment.end) &&
        segment.start >= 0 &&
        segment.end > segment.start &&
        typeof segment.text === "string" &&
        segment.text.trim().length > 0,
    )
    .sort((a, b) => a.start - b.start);

  if (validSegments.length === 0) return [];

  const moments: DetectedMoment[] = [];

  for (let i = 0; i < validSegments.length; i++) {
    const selected: TranscriptSegment[] = [];
    const start = validSegments[i].start;

    for (let j = i; j < validSegments.length; j++) {
      const segment = validSegments[j];

      if (segment.start - start > MAX_CLIP_DURATION) break;

      if (segment.end - start > MAX_CLIP_DURATION) break;

      selected.push(segment);

      const duration = segment.end - start;
      const endsSentence = /[.!?]["')\]]?$/.test(segment.text.trim());

      if (
        duration >= TARGET_CLIP_DURATION &&
        (endsSentence || duration >= MAX_CLIP_DURATION)
      ) {
        break;
      }
    }

    if (selected.length === 0) continue;

    const end = selected[selected.length - 1].end;
    const duration = end - start;

    if (
      duration < MIN_CLIP_DURATION ||
      duration > MAX_CLIP_DURATION
    ) {
      continue;
    }

    const combinedText = selected
      .map((segment) => segment.text.trim())
      .join(" ");

    const evaluation = scoreMoment(combinedText, selected);

    if (evaluation.score < 15) continue;

    moments.push({
      title: createTitle(combinedText),
      startTime: start,
      endTime: end,
      duration: Number(duration.toFixed(2)),
      score: evaluation.score,
      reason: evaluation.reason,
    });
  }

  const rankedMoments = moments.sort(
    (a, b) =>
      b.score - a.score ||
      a.startTime - b.startTime,
  );

  const selectedMoments: DetectedMoment[] = [];

  for (const candidate of rankedMoments) {
    const overlapsTooMuch = selectedMoments.some((existing) => {
      const overlap = Math.max(
        0,
        Math.min(candidate.endTime, existing.endTime) -
          Math.max(candidate.startTime, existing.startTime),
      );

      const shorterDuration = Math.min(
        candidate.duration,
        existing.duration,
      );

      return overlap / shorterDuration >= 0.35;
    });

    if (!overlapsTooMuch) {
      selectedMoments.push(candidate);
    }

    if (selectedMoments.length >= MAX_CLIPS) break;
  }

  return selectedMoments.sort(
    (a, b) => a.startTime - b.startTime,
  );
}
