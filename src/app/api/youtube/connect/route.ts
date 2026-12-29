import { NextResponse } from "next/server";
import { connection } from "next/server";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
function createSignedState(userId: string, nonce: string): string {  const key = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;

  if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error("OAuth signing key is not configured.");
  }

  const payload = Buffer.from(
    JSON.stringify({
      userId,
nonce,
      expiresAt: Date.now() + 10 * 60 * 1000,
    }),
  ).toString("base64url");

  const signature = createHmac("sha256", Buffer.from(key, "hex"))
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export async function GET() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 },
      );
    }

    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims?.sub) {
      return NextResponse.json(
        { error: "You must sign in first." },
        { status: 401 },
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const redirectUri = process.env.YOUTUBE_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      return NextResponse.json(
        { error: "Google OAuth is not configured." },
        { status: 503 },
      );
    }

    const redirectUrl = new URL(redirectUri);

    if (
      redirectUrl.protocol !== "https:" &&
      redirectUrl.hostname !== "localhost"
    ) {
      return NextResponse.json(
        { error: "Invalid OAuth redirect configuration." },
        { status: 500 },
      );
    }

   const nonce = randomBytes(32).toString("hex");
const state = createSignedState(data.claims.sub, nonce);

const { error: stateError } = await supabase
  .from("youtube_oauth_states")
  .insert({
    nonce_hash: createHash("sha256").update(nonce).digest("hex"),
    user_id: data.claims.sub,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });

if (stateError) {
  console.error("YouTube OAuth state registration failed:", {
  code: stateError.code,
  message: stateError.message,
  details: stateError.details,
  hint: stateError.hint,
});
  return NextResponse.json(
    { error: "Unable to start YouTube connection." },
    { status: 500 },
  );
}

    const authorizationUrl = new URL(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );

    authorizationUrl.searchParams.set("client_id", clientId);
    authorizationUrl.searchParams.set("redirect_uri", redirectUri);
    authorizationUrl.searchParams.set("response_type", "code");
    authorizationUrl.searchParams.set(
      "scope",
      "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
    );
    authorizationUrl.searchParams.set("access_type", "offline");
    authorizationUrl.searchParams.set("prompt", "consent");
    authorizationUrl.searchParams.set("state", state);

    const response = NextResponse.redirect(authorizationUrl);

    response.cookies.set("youtube_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (error) {
    console.error("YouTube connect error:", error);

    return NextResponse.json(
      { error: "Unable to start YouTube connection." },
      { status: 500 },
    );
  }
}