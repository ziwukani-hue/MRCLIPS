import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connection } from "next/server";
export async function GET() {
  await connection();

  try {    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 },
      );
    }

    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        { error: "You must sign in first." },
        { status: 401 },
      );
    }

    const userId = authData.claims.sub;

    const { data, error } = await supabase
      .from("youtube_connections")
      .select(
        "channel_id, channel_title, channel_thumbnail_url, token_expires_at",
      )
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("YouTube status lookup failed:", error);

      return NextResponse.json(
        { error: "Could not check YouTube connection." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      connected: Boolean(data?.channel_id),
      channel: data
        ? {
            id: data.channel_id,
            title: data.channel_title,
            thumbnailUrl: data.channel_thumbnail_url,
            tokenExpiresAt: data.token_expires_at,
          }
        : null,
    });
  } catch (error) {
    console.error("YouTube status error:", error);

    return NextResponse.json(
      { error: "Unable to check YouTube status." },
      { status: 500 },
    );
  }
}