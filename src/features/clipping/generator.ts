import { spawn } from "node:child_process";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type ClipAspectRatio =
  | "original"
  | "portrait"
  | "square"
  | "landscape";

export interface ClipGenerationInput {
  videoPath: string;
  outputDirectory: string;
  startTime: number;
  endTime: number;
  aspectRatio?: ClipAspectRatio;
  subtitlePath?: string;
}

export interface GeneratedClip {
  id: string;
  fileName: string;
  filePath: string;
  duration: number;
}

const aspectRatioFilters: Record<
  Exclude<ClipAspectRatio, "original">,
  string
> = {
  portrait:
    "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
  square:
    "scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080",
  landscape:
    "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080",
};

export async function generateClip(
  input: ClipGenerationInput,
): Promise<GeneratedClip> {
  const {
    videoPath,
    outputDirectory,
    startTime,
    endTime,
    aspectRatio = "original",
    subtitlePath,
  } = input;

  if (
    !Number.isFinite(startTime) ||
    !Number.isFinite(endTime) ||
    startTime < 0 ||
    endTime <= startTime ||
    endTime - startTime > 60
  ) {
    throw new Error("Invalid clip timestamps.");
  }

  if (
    !["original", "portrait", "square", "landscape"].includes(
      aspectRatio,
    )
  ) {
    throw new Error("Invalid video aspect ratio.");
  }

  const id = randomUUID();
  const fileName = `${id}.mp4`;
  const filePath = path.join(outputDirectory, fileName);

  const filters: string[] = [];

  if (aspectRatio !== "original") {
    filters.push(aspectRatioFilters[aspectRatio]);
  }

  if (subtitlePath) {
    const safeSubtitlePath = subtitlePath
      .replace(/\\/g, "/")
      .replace(/:/g, "\\:")
      .replace(/'/g, "'\\''");

    filters.push(
      `subtitles='${safeSubtitlePath}':force_style='FontName=Arial,FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=1,Alignment=2,MarginV=60'`,
    );
  }

  const args = [
    "-hide_banner",
    "-loglevel", "error",
    "-y",
    "-ss", String(startTime),
    "-i", videoPath,
    "-t", String(endTime - startTime),
    "-map", "0:v:0",
    "-map", "0:a?",
  ];

  if (filters.length > 0) {
    args.push("-vf", filters.join(","));
  }

  args.push(
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "23",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-movflags", "+faststart",
    filePath,
  );

  try {
    await new Promise<void>((resolve, reject) => {
      const ffmpeg = spawn("ffmpeg", args, {
        windowsHide: true,
      });

      let errorOutput = "";

      ffmpeg.stderr.on("data", (chunk) => {
        errorOutput += chunk.toString();
      });

      ffmpeg.on("error", reject);

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            new Error(
              errorOutput || "FFmpeg clip generation failed.",
            ),
          );
        }
      });
    });
  } catch (error) {
    await unlink(filePath).catch(() => undefined);
    throw error;
  }

  return {
    id,
    fileName,
    filePath,
    duration: endTime - startTime,
  };
}