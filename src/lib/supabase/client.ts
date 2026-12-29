"use client";

/**
 * Supabase browser client.
 *
 * Uses `@supabase/ssr`'s `createBrowserClient` so the session is persisted in
 * cookies (shared with the server client), never in localStorage. Only the
 * public URL and publishable/anon key are read here.
 *
 * Server Actions perform the actual sign-in/sign-up/sign-out in this app; this
 * factory is available for future client-side Supabase features. The singleton
 * avoids creating multiple GoTrue instances in one tab.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";

let browserClient: SupabaseClient | null = null;

export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient) return browserClient;

  const { supabaseUrl, supabaseAnonKey } = getEnv();
  if (!supabaseUrl || !supabaseAnonKey) return null;

  browserClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
  return browserClient;
}
