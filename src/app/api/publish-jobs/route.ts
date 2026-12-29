import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";

export async function GET() {
  await connection();

  try {
    const user = await requireUser("/queue");
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 },
      );
    }

    const { data, error } = await supabase
      .from("publish_jobs")
      .select(`
        id,
        clip_id,
        platform,
        status,
        scheduled_at,
        published_at,
        error_message,
        created_at,
        clips (
          title,
          duration
        )
      `)
      .eq("user_id", user.id)
      .order("scheduled_at", { ascending: true });

    if (error) {
      console.error("Publishing queue lookup failed:", error);

      return NextResponse.json(
        { error: "Could not load publishing queue." },
        { status: 500 },
      );
    }

    return NextResponse.json({ jobs: data ?? [] });
  } catch (error) {
    console.error("Publishing queue error:", error);

    return NextResponse.json(
      { error: "Unable to load publishing queue." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  await connection();

  try {
    const user = await requireUser("/queue");
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 },
      );
    }

    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("clipId" in body) ||
      !("scheduledAt" in body) ||
      typeof body.clipId !== "string" ||
      typeof body.scheduledAt !== "string"
    ) {
      return NextResponse.json(
        { error: "A valid clip and scheduled date are required." },
        { status: 400 },
      );
    }

    const scheduledDate = new Date(body.scheduledAt);

    if (
      !Number.isFinite(scheduledDate.getTime()) ||
      scheduledDate.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Choose a valid future date and time." },
        { status: 400 },
      );
    }

    const { data: clip, error: clipError } = await supabase
      .from("clips")
      .select("id")
      .eq("id", body.clipId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (clipError || !clip) {
      return NextResponse.json(
        { error: "Clip not found." },
        { status: 404 },
      );
    }

    const { data, error } = await supabase
      .from("publish_jobs")
      .insert({
        user_id: user.id,
        clip_id: clip.id,
        platform: "youtube",
        status: "scheduled",
        scheduled_at: scheduledDate.toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Publishing job creation failed:", error);

      return NextResponse.json(
        { error: "Could not schedule this clip." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { success: true, job: data },
      { status: 201 },
    );
  } catch (error) {
    console.error("Publishing job creation error:", error);

    return NextResponse.json(
      { error: "Unable to schedule this clip." },
      { status: 500 },
    );
  }
}