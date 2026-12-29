import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 },
      );
    }

    const { data, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !data?.claims?.sub) {
      return NextResponse.json(
        { error: "You must sign in first." },
        { status: 401 },
      );
    }

    const { error } = await supabase
      .from("youtube_connections")
      .delete()
      .eq("user_id", data.claims.sub);

    if (error) {
      console.error("YouTube disconnect failed:", error);

      return NextResponse.json(
        { error: "Could not disconnect YouTube." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "YouTube connection removed.",
    });
  } catch (error) {
    console.error("YouTube disconnect error:", error);

    return NextResponse.json(
      { error: "Unable to disconnect YouTube." },
      { status: 500 },
    );
  }
}