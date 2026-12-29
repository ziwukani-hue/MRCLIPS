import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/features/auth/session";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  await connection();

  try {
    const user = await requireUser("/queue");
    const { id } = await params;
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 },
      );
    }

    const { data, error } = await supabase
      .from("publish_jobs")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("status", "scheduled")
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Publishing job cancellation failed:", error);

      return NextResponse.json(
        { error: "Could not cancel this scheduled post." },
        { status: 500 },
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Scheduled post not found or cannot be cancelled." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Scheduled post cancelled.",
    });
  } catch (error) {
    console.error("Publishing job cancellation error:", error);

    return NextResponse.json(
      { error: "Unable to cancel scheduled post." },
      { status: 500 },
    );
  }
}