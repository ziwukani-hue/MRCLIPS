import type { AuthError } from "@supabase/supabase-js";

/**
 * User-facing messages for common Supabase Auth errors.
 * Raw provider messages are never shown directly so we don't leak internals
 * and so users get an actionable next step.
 */
const CODE_MESSAGES: Record<string, string> = {
  invalid_credentials: "Incorrect email or password. Please try again.",
  email_not_confirmed:
    "Your email address isn't confirmed yet. Open the confirmation link we emailed you, then sign in.",
  user_already_exists: "An account with this email already exists. Sign in instead.",
  email_exists: "An account with this email already exists. Sign in instead.",
  weak_password:
    "That password is too weak. Use at least 8 characters and avoid common passwords.",
  over_request_rate_limit:
    "Too many attempts. Please wait a moment before trying again.",
  over_email_send_rate_limit:
    "Too many emails have been requested. Please wait a few minutes before trying again.",
  signup_disabled:
    "New account sign-ups are disabled for this project. Contact the project owner.",
  email_provider_disabled: "Email and password sign-in is disabled for this project.",
  provider_disabled: "Email and password sign-in is disabled for this project.",
  validation_failed: "Please check the email address and password you entered.",
  email_address_invalid: "Enter a valid email address.",
  email_address_not_authorized:
    "That email address isn't allowed to sign in to this project.",
  captcha_failed: "We couldn't verify that you're human. Please try again.",
  user_banned: "This account has been suspended.",
  session_expired: "Your session has expired. Please sign in again.",
  reauthentication_needed: "Please sign in again to continue.",
  refresh_token_not_found: "Your session has expired. Please sign in again.",
  bad_jwt: "Your session is invalid. Please sign in again.",
};

const NETWORK_MESSAGE =
  "We couldn't reach the authentication service. Check your internet connection and try again.";
const FALLBACK_MESSAGE =
  "Something went wrong while processing your request. Please try again.";

export function getAuthErrorMessage(error: AuthError): string {
  if (error.code && CODE_MESSAGES[error.code]) {
    return CODE_MESSAGES[error.code];
  }

  const message = (error.message ?? "").toLowerCase();

  if (message.includes("invalid login credentials")) {
    return CODE_MESSAGES.invalid_credentials;
  }
  if (message.includes("email not confirmed")) {
    return CODE_MESSAGES.email_not_confirmed;
  }
  if (message.includes("already registered") || message.includes("already exists")) {
    return CODE_MESSAGES.user_already_exists;
  }
  if (
    message.includes("password should be") ||
    message.includes("weak password") ||
    message.includes("password is too weak")
  ) {
    return CODE_MESSAGES.weak_password;
  }
  if (error.status === 429 || message.includes("rate limit") || message.includes("too many requests")) {
    return CODE_MESSAGES.over_request_rate_limit;
  }
  if (message.includes("invalid email") || message.includes("unable to validate email")) {
    return CODE_MESSAGES.email_address_invalid;
  }
  if (
    error.name === "AuthRetryableFetchError" ||
    message.includes("failed to fetch") ||
    message.includes("network") ||
    message.includes("fetch failed")
  ) {
    return NETWORK_MESSAGE;
  }

  return FALLBACK_MESSAGE;
}
