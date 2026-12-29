"use server";

import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSafeRedirectPath } from "@/lib/auth/routes";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthErrorMessage } from "./errors";
import type { AuthFieldErrors, AuthFormState } from "./form-state";
import {
  normalizeEmail,
  validateEmail,
  validateNewPassword,
} from "./validation";

const NOT_CONFIGURED_MESSAGE =
  "Authentication isn't configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the dev server.";

const NETWORK_MESSAGE =
  "We couldn't reach the authentication service. Check your internet connection and try again.";

function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function hasFieldErrors(errors: AuthFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

function errorState(
  message: string,
  email: string,
  fieldErrors?: AuthFieldErrors,
): AuthFormState {
  return { status: "error", message, email, fieldErrors };
}

/**
 * Public origin for auth email links. Set NEXT_PUBLIC_SITE_URL in production;
 * otherwise the current request origin is used (correct for localhost and
 * most preview deployments).
 */
async function getRequestOrigin(): Promise<string> {
  const env = getEnv();
  if (env.siteUrl) return env.siteUrl;

  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  if (origin) return origin.replace(/\/+$/, "");

  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto =
    requestHeaders.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "development" ? "http" : "https");
  if (host) return `${proto}://${host}`;

  return "http://localhost:3000";
}

export async function signInAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = normalizeEmail(readFormString(formData, "email"));
  const password = readFormString(formData, "password");
  const next = getSafeRedirectPath(readFormString(formData, "next"));

  const fieldErrors: AuthFieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  if (!password) fieldErrors.password = "Enter your password.";

  if (hasFieldErrors(fieldErrors)) {
    return errorState(
      "Please fix the highlighted fields and try again.",
      email,
      fieldErrors,
    );
  }

  if (!isSupabaseConfigured()) {
    return errorState(NOT_CONFIGURED_MESSAGE, email);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return errorState(NOT_CONFIGURED_MESSAGE, email);

  let authError: AuthError | null = null;
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    authError = error;
  } catch {
    return errorState(NETWORK_MESSAGE, email);
  }

  if (authError) {
    return errorState(getAuthErrorMessage(authError), email);
  }

  redirect(next);
}

export async function signUpAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = normalizeEmail(readFormString(formData, "email"));
  const password = readFormString(formData, "password");
  const confirmPassword = readFormString(formData, "confirmPassword");
  const next = getSafeRedirectPath(readFormString(formData, "next"));

  const fieldErrors: AuthFieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) fieldErrors.email = emailError;
  const passwordError = validateNewPassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  if (!confirmPassword) {
    fieldErrors.confirmPassword = "Confirm your password.";
  } else if (password && confirmPassword !== password) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  if (hasFieldErrors(fieldErrors)) {
    return errorState(
      "Please fix the highlighted fields and try again.",
      email,
      fieldErrors,
    );
  }

  if (!isSupabaseConfigured()) {
    return errorState(NOT_CONFIGURED_MESSAGE, email);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return errorState(NOT_CONFIGURED_MESSAGE, email);

  const origin = await getRequestOrigin();

  let authError: AuthError | null = null;
  let hasSession = false;
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Must be allowlisted in Supabase Dashboard -> Authentication -> URL Configuration.
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });
    authError = error;
    hasSession = Boolean(data.session);
  } catch {
    return errorState(NETWORK_MESSAGE, email);
  }

  if (authError) {
    return errorState(getAuthErrorMessage(authError), email);
  }

  // When "Confirm email" is disabled in Supabase, sign-up returns a session.
  if (hasSession) {
    redirect(next);
  }

  // When "Confirm email" is enabled, the account must be confirmed by email.
  // This wording also covers Supabase's anti-enumeration response for an
  // email address that is already registered.
  return {
    status: "success",
    message:
      `If this is a new account, we've sent a confirmation link to ${email}. ` +
      "Open the link to activate your account, then sign in. If the email " +
      "doesn't arrive within a few minutes, check your spam folder. Already " +
      "registered? Use the sign-in link below instead.",
    email,
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    try {
      // Local scope clears this device's session cookies before revoking the
      // refresh token, so signing out still succeeds if the network is down.
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Redirect regardless; the proxy will reject any stale session on the
      // next protected request.
    }
  }
  redirect("/auth?signedOut=1");
}
