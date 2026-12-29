import { NextResponse } from "next/server";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";
import { generateClip } from "@/features/clipping/generator";

interface RequestedMoment {
  title: string;
  startTime: number;
  endTime: number;
  score: number;
}

export async function POST(request: Request) {
  const generatedFiles: string[] = [];

  try {
    const user = await requireUser("/dashboard");
    const body = await request.json();

    const videoId = body.videoId;
    const moments = body.moments;

    if (
      typeof videoId !== "string" ||
      !Array.isArray(moments) ||
      moments.length === 0 ||
      moments.length > 5
    ) {
      return NextResponse.json(
        { error: "Provide a video ID and between 1 and 5 moments." },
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

const { data: video, error: videoError } = await supabase
      .from("videos")
      .select("id, user_id, storage_path, duration")
      .eq("id", videoId)
      .eq("user_id", user.id)
      .single();

    if (videoError || !video) {
      return NextResponse.json(
        { error: "Video not found." },
        { status: 404 },
      );
    }

    const validMoments = moments as RequestedMoment[];

    for (const moment of validMoments) {
      if (
        typeof moment.title !== "string" ||
        moment.title.trim().length === 0 ||
        moment.title.length > 200 ||
        !Number.isFinite(moment.startTime) ||
        !Number.isFinite(moment.endTime) ||
        !Number.isFinite(moment.score) ||
        moment.startTime < 0 ||
        moment.endTime <= moment.startTime ||
        moment.endTime - moment.startTime > 60 ||
        moment.endTime > video.duration
      ) {
        return NextResponse.json(
          { error: "One or more clip timestamps are invalid." },
          { status: 400 },
        );
      }
    }

    const storageRoot = path.resolve(process.cwd(), "storage");

    const videoPath = path.resolve(
      storageRoot,
      video.storage_path,
    );

    const relativeVideoPath = path.relative(
      storageRoot,
      videoPath,
    );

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

    const outputDirectory = path.resolve(
      storageRoot,
      user.id,
      "clips",
    );

    await mkdir(outputDirectory, { recursive: true });

    const generatedClips = [];

    for (const moment of validMoments) {
      const clip = await generateClip({
        videoPath,
        outputDirectory,
        startTime: moment.startTime,
        endTime: moment.endTime,
      });

      generatedFiles.push(clip.filePath);

      generatedClips.push({
        id: clip.id,
        user_id: user.id,
        source_video_id: video.id,
        title: moment.title.trim(),
        start_time: moment.startTime,
        end_time: moment.endTime,
        duration: clip.duration,
        storage_path: `${user.id}/clips/${clip.fileName}`,
        score: Math.round(moment.score),
      });
    }

    const { data: savedClips, error: insertError } = await supabase
      .from("clips")
      .insert(generatedClips)
      .select();

    if (insertError || !savedClips) {
      throw new Error("Could not save generated clips.");
    }

    return NextResponse.json({
      success: true,
      totalClips: savedClips.length,
      clips: savedClips,
    });
  } catch (error) {
    await Promise.all(
      generatedFiles.map((file) =>
        unlink(file).catch(() => undefined),
      ),
    );

    console.error("MRCLIPS clip generation error:", error);

    return NextResponse.json(
      { error: "Could not generate clips." },
      { status: 500 },
    );
  }
}