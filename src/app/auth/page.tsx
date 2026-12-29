import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getSafeRedirectPath } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sign in",
};

// searchParams is a request-time API and auth state is per-request, so this
// route must render dynamically (cacheComponents is enabled in next.config).
export const instant = false;

const CALLBACK_ERROR_MESSAGE =
  "We couldn't confirm your email link. It may have expired, already been used, or been opened in a different browser from the one you signed up in. Try signing in, or create a new account for a fresh link.";

function firstValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

interface AuthPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const next = getSafeRedirectPath(firstValue(params.next));
  const configured = isSupabaseConfigured();
  const signedOut = firstValue(params.signedOut) === "1";
  const callbackError =
    firstValue(params.error) === "callback" ? CALLBACK_ERROR_MESSAGE : null;

  return (
    <AuthShell
      title="Sign in"
      subtitle="Sign in to your MRCLIPS workspace and pick up where you left off."
    >
      <SignInForm
        configured={configured}
        next={next}
        notice={
          signedOut ? "You've been signed out. Sign in again to continue." : null
        }
        initialError={callbackError}
      />
    </AuthShell>
  );
}
