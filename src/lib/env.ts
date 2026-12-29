/**
 * Environment access and validation for MRCLIPS.
 *
 * Only client-safe configuration is read here. Values are read from variables
 * that are already present in the environment; nothing is invented.
 *
 * NEVER add a Supabase secret key (sb_secret_... / service_role) to this file
 * or to any NEXT_PUBLIC_* variable. The publishable/anon key is designed to be
 * shipped to the browser; secret keys must stay server-only and are not needed
 * for authentication.
 */

export interface AppEnv {
  supabaseUrl: string | null;
  /** Publishable key (sb_publishable_...) or the legacy anon public key. */
  supabaseAnonKey: string | null;
  /** Optional public site URL, used for email confirmation redirects. */
  siteUrl: string | null;
}

function normalize(value: string | undefined): string | null {
  return value && value.trim() ? value.trim() : null;
}

function readUrl(value: string | undefined): string | null {
  const raw = normalize(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return raw.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

// Direct `process.env.NEXT_PUBLIC_*` member access is required so Next.js can
// inline these values into the browser bundle when the browser client is used.
export function getEnv(): AppEnv {
  return {
    supabaseUrl: normalize(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseAnonKey:
      normalize(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ??
      normalize(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    siteUrl: readUrl(process.env.NEXT_PUBLIC_SITE_URL),
  };
}

export function isSupabaseConfigured(env: AppEnv = getEnv()): boolean {
  if (!env.supabaseUrl || !env.supabaseAnonKey) return false;
  try {
    const url = new URL(env.supabaseUrl);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
