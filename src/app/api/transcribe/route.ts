
import { NextResponse } from "next/server";
import { spawn } from "node:child_process";
import path from "node:path";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import { detectMoments } from "@/features/clipping/detector";

const TRANSCRIPTION_MODEL = "base";

export async function POST(request: Request) {
  try {
    const user = await requireUser("/dashboard");
    const body = await request.json();
    const videoId = body.videoId;

    if (typeof videoId !== "string" || !videoId) {
      return NextResponse.json(
        { error: "A valid video ID is required." },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database connection unavailable." },
        { status: 500 },
      );
    }

    const { data: video, error } = await supabase
      .from("videos")
      .select(
        "id, user_id, storage_path, transcript, transcript_model",
      )
      .eq("id", videoId)
      .eq("user_id", user.id)
      .single();

    if (error || !video) {
      return NextResponse.json(
        { error: "Video not found." },
        { status: 404 },
      );
    }

    // Reuse a transcript created by the current model.
    if (
      video.transcript_model === TRANSCRIPTION_MODEL &&
      video.transcript &&
      typeof video.transcript === "object" &&
      Array.isArray(
        (video.transcript as { segments?: unknown }).segments,
      )
    ) {
      const cached = video.transcript as {
        language: string;
        language_probability: number;
        segments: Array<{
          start: number;
          end: number;
          text: string;
        }>;
      };

      const moments = detectMoments(cached.segments);

      return NextResponse.json({
        success: true,
        videoId,
        language: cached.language,
        language_probability: cached.language_probability,
        segments: cached.segments,
        moments,
        totalMoments: moments.length,
        cached: true,
      });
    }

    const storageRoot = path.resolve(process.cwd(), "storage");
    const videoPath = path.resolve(storageRoot, video.storage_path);

    const relativeVideoPath = path.relative(storageRoot, videoPath);

    if (
      !relativeVideoPath ||
      relativeVideoPath.startsWith("..") ||
      path.isAbsolute(relativeVideoPath) ||
      video.user_id !== user.id
    ) {
      return NextResponse.json(
        { error: "Invalid video storage path." },
        { status: 403 },
      );
    }

    const pythonPath = path.resolve(
      process.cwd(),
      ".venv",
      "Scripts",
      "python.exe",
    );

    const scriptPath = path.resolve(
      process.cwd(),
      "scripts",
      "transcribe.py",
    );

    const result = await new Promise<string>((resolve, reject) => {
      const child = spawn(
        pythonPath,
        [scriptPath, videoPath],
        { windowsHide: true },
      );

      let output = "";
      let errorOutput = "";

      child.stdout.on("data", (chunk) => {
        output += chunk.toString();
      });

      child.stderr.on("data", (chunk) => {
        errorOutput += chunk.toString();
      });

      child.on("error", reject);

      child.on("close", (code) => {
        if (code !== 0) {
          reject(new Error(errorOutput || "Transcription failed."));
          return;
        }

        resolve(output);
      });
    });

    const transcription = JSON.parse(result);

    if (
      !transcription.success ||
      transcription.model !== TRANSCRIPTION_MODEL ||
      !Array.isArray(transcription.segments)
    ) {
      return NextResponse.json(
        { error: "Transcription failed or returned an unexpected model." },
        { status: 500 },
      );
    }

    const transcriptToSave = {
      language: transcription.language,
      language_probability: transcription.language_probability,
      segments: transcription.segments,
    };

    // Save the transcript for the next analysis.
    const { error: saveError } = await supabase
      .from("videos")
      .update({
        transcript: transcriptToSave,
        transcript_model: TRANSCRIPTION_MODEL,
        transcript_created_at: new Date().toISOString(),
      })
      .eq("id", videoId)
      .eq("user_id", user.id);

    if (saveError) {
      console.error("Could not cache transcript:", saveError);
    }

    const moments = detectMoments(transcription.segments);

    return NextResponse.json({
      success: true,
      videoId,
      language: transcription.language,
      language_probability: transcription.language_probability,
      segments: transcription.segments,
      moments,
      totalMoments: moments.length,
      cached: false,
    });
  } catch (error) {
    console.error("MRCLIPS transcription error:", error);

    return NextResponse.json(
      { error: "Could not transcribe this video." },
      { status: 500 },
    );
  }
}
