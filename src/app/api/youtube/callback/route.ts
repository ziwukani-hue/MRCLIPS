import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface OAuthState {
  userId: string;
  nonce: string;
  expiresAt: number;
}

function verifyState(value: string): OAuthState | null {
  const key = process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY;

  if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
    return null;
  }

  const parts = value.split(".");

  if (parts.length !== 2) return null;

  const [payload, signature] = parts;

  try {
    const expected = createHmac("sha256", Buffer.from(key, "hex"))
      .update(payload)
      .digest();

    const received = Buffer.from(signature, "base64url");

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return null;
    }

    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("userId" in parsed) ||
      typeof parsed.userId !== "string" ||
      !parsed.userId ||
      !("nonce" in parsed) ||
      typeof parsed.nonce !== "string" ||
      !parsed.nonce ||
      !("expiresAt" in parsed) ||
      typeof parsed.expiresAt !== "number" ||
      !Number.isFinite(parsed.expiresAt) ||
      parsed.expiresAt <= Date.now()
    ) {
      return null;
    }

    return {
      userId: parsed.userId,
      nonce: parsed.nonce,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}
export async function GET(request: NextRequest) {
  await connection();

  const stateCookie = request.cookies.get("youtube_oauth_state")?.value;
  const suppliedState = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  const googleError = request.nextUrl.searchParams.get("error");

  const response = (path: string) => {
    const result = NextResponse.redirect(new URL(path, request.url));
    result.cookies.delete("youtube_oauth_state");
    return result;
  };

  if (!stateCookie || !suppliedState || stateCookie !== suppliedState) {
    return response("/social?youtube=invalid_state");
  }

  const state = verifyState(suppliedState);

  if (!state) {
    return response("/social?youtube=expired_state");
  }

  if (googleError || !code) {
    return response("/social?youtube=authorization_failed");
  }

  try {
    const supabase = await createSupabaseServerClient();

    if (!supabase) {
      return response("/social?youtube=configuration_error");
    }

    const { data, error } = await supabase.auth.getClaims();

       if (
      error ||
      !data?.claims?.sub ||
      data.claims.sub !== state.userId
    ) {
      return response("/social?youtube=session_mismatch");
    }

    const nonceHash = createHash("sha256")
      .update(state.nonce)
      .digest("hex");

    const { data: stateConsumed, error: consumeError } =
      await supabase.rpc("consume_youtube_oauth_state", {
        p_nonce_hash: nonceHash,
        p_user_id: state.userId,
      });

    if (consumeError || stateConsumed !== true) {
      console.error("YouTube OAuth state could not be consumed.");
      return response("/social?youtube=invalid_state");
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.YOUTUBE_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      return response("/social?youtube=configuration_error");
    }

   const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
        cache: "no-store",
signal: AbortSignal.timeout(15000),
      },
    );

    if (!tokenResponse.ok) {
      console.error("Google token exchange failed:", tokenResponse.status);
      return response("/social?youtube=token_exchange_failed");
    }

    const tokenData: unknown = await tokenResponse.json();

  if (
  typeof tokenData !== "object" ||
  tokenData === null ||
  !("access_token" in tokenData) ||
  typeof tokenData.access_token !== "string" ||
  !("expires_in" in tokenData) ||
  typeof tokenData.expires_in !== "number" ||
  ("refresh_token" in tokenData &&
    typeof tokenData.refresh_token !== "string")
) {
  return response("/social?youtube=invalid_token_response");
}
    const { encryptToken } = await import("@/lib/security/token-encryption");

    const accessTokenEncrypted = encryptToken(tokenData.access_token);
    const { data: existingConnection, error: existingConnectionError } =
  await supabase
    .from("youtube_connections")
    .select("refresh_token_encrypted")
    .eq("user_id", state.userId)
    .maybeSingle();

if (existingConnectionError) {
  console.error("Existing YouTube connection lookup failed.");
  return response("/social?youtube=save_failed");
}

const refreshToken =
  "refresh_token" in tokenData &&
  typeof tokenData.refresh_token === "string"
    ? tokenData.refresh_token
    : null;

const refreshTokenEncrypted = refreshToken
  ? encryptToken(refreshToken)
  : existingConnection?.refresh_token_encrypted;

if (!refreshTokenEncrypted) {
  return response("/social?youtube=missing_refresh_token");
}

   const channelResponse = await fetch(
  "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
  {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  },
);

    if (!channelResponse.ok) {
      console.error("YouTube channel lookup failed:", channelResponse.status);
      return response("/social?youtube=channel_lookup_failed");
    }

    const channelData: unknown = await channelResponse.json();

    if (
      typeof channelData !== "object" ||
      channelData === null ||
      !("items" in channelData) ||
      !Array.isArray(channelData.items) ||
      !channelData.items[0]
    ) {
      return response("/social?youtube=no_channel");
    }

    const channel = channelData.items[0] as {
      id?: string;
      snippet?: {
        title?: string;
        thumbnails?: {
          default?: { url?: string };
        };
      };
    };

    if (!channel.id) {
      return response("/social?youtube=no_channel");
    }

    const expiresAt = new Date(
      Date.now() + tokenData.expires_in * 1000,
    ).toISOString();

    const { error: saveError } = await supabase
      .from("youtube_connections")
      .upsert(
        {
          user_id: state.userId,
          channel_id: channel.id,
          channel_title: channel.snippet?.title ?? "YouTube channel",
          channel_thumbnail_url:
            channel.snippet?.thumbnails?.default?.url ?? null,
          token_expires_at: expiresAt,
          access_token_encrypted: accessTokenEncrypted,
          refresh_token_encrypted: refreshTokenEncrypted,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

    if (saveError) {
      console.error("YouTube connection save failed:", saveError);
      return response("/social?youtube=save_failed");
    }

    return response("/social?youtube=connected");
  } catch (error) {
    console.error("YouTube callback error:", error);
    return response("/social?youtube=callback_failed");
  }
}