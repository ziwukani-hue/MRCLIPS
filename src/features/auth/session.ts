/**
 * Server-side authentication helpers (Data Access Layer).
 *
 * Always verifies the JWT claims instead of trusting cookies. React `cache`
 * deduplicates the check across a Server Component render pass.
 */
import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { JwtPayload } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
}

function readMetadataString(metadata: unknown, key: string): string | null {
  if (typeof metadata !== "object" || metadata === null) return null;
  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function claimsToAuthUser(claims: JwtPayload): AuthUser {
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    displayName:
      readMetadataString(claims.user_metadata, "full_name") ??
      readMetadataString(claims.user_metadata, "name"),
    avatarUrl: readMetadataString(claims.user_metadata, "avatar_url"),
  };
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  // Auth state must be evaluated on every request. Without this, a production
  // build made before env vars exist would bake a redirect into the static
  // output, which would later fight the proxy once auth is configured.
  await connection();

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims) return null;
    return claimsToAuthUser(data.claims);
  } catch {
    return null;
  }
});

/**
 * Ensures the current visitor is signed in. Redirects to the sign-in page when
 * the session is missing or invalid. Call from protected layouts, pages and
 * Server Actions before touching user data.
 */
export async function requireUser(returnTo = "/dashboard"): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    const safeReturnTo = returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/dashboard";
    redirect(`/auth?next=${encodeURIComponent(safeReturnTo)}`);
  }
  return user;
}
