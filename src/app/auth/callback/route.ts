import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_AUTHENTICATED_PATH, getSafeRedirectPath } from "@/lib/auth/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const EMAIL_OTP_TYPES = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const;

type SupportedEmailOtpType = (typeof EMAIL_OTP_TYPES)[number];

function isSupportedEmailOtpType(value: string | null): value is SupportedEmailOtpType {
  return value !== null && (EMAIL_OTP_TYPES as readonly string[]).includes(value);
}

function redirectTo(request: NextRequest, path: string): NextResponse {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function fail(request: NextRequest): NextResponse {
  return redirectTo(request, "/auth?error=callback");
}

/**
 * Handles email confirmation / verification redirects from Supabase.
 *
 * Supports both:
 * - PKCE `?code=...` (the @supabase/ssr default)
 * - `?token_hash=...&type=...` (for custom email templates that link directly
 *   to this route)
 *
 * The confirmation link must be opened in the same browser that started
 * sign-up when using PKCE, because the code verifier lives in a cookie.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = getSafeRedirectPath(
    searchParams.get("next"),
    DEFAULT_AUTHENTICATED_PATH,
  );

  // Supabase reports expired/invalid links via query parameters.
  if (searchParams.get("error") || searchParams.get("error_description")) {
    return fail(request);
  }

  if (!code && !(tokenHash && isSupportedEmailOtpType(type))) {
    return fail(request);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return fail(request);
  }

  try {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return redirectTo(request, next);
      return fail(request);
    }

    if (tokenHash && isSupportedEmailOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });
      if (!error) return redirectTo(request, next);
    }
  } catch {
    return fail(request);
  }

  return fail(request);
}
