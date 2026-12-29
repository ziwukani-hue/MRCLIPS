import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { getSafeRedirectPath } from "@/lib/auth/routes";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Create account",
};

// searchParams is a request-time API and auth state is per-request, so this
// route must render dynamically (cacheComponents is enabled in next.config).
export const instant = false;

function firstValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

interface SignUpPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const params = await searchParams;
  const next = getSafeRedirectPath(firstValue(params.next));
  const configured = isSupabaseConfigured();

  return (
    <AuthShell
      title="Create account"
      subtitle="Join MRCLIPS to clip, caption and publish your videos."
    >
      <SignUpForm configured={configured} next={next} />
    </AuthShell>
  );
}
