/**
 * Supabase server client for Server Components, Server Actions and Route
 * Handlers.
 *
 * A new client is created for every request. The session lives in cookies
 * managed by `@supabase/ssr`; the proxy refreshes tokens before Server
 * Components render, so read-only cookie writes from Server Components can be
 * ignored.
 *
 * Returns null until Supabase is configured (see src/lib/env.ts).
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getEnv, isSupabaseConfigured } from "@/lib/env";

export async function createSupabaseServerClient() {
  const env = getEnv();
  if (!isSupabaseConfigured(env) || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
          // Cache headers returned by @supabase/ssr belong on an HTTP
          // response. Server Components cannot set them; the proxy applies
          // them for rendered pages and redirects. Server Actions and Route
          // Handlers using this cookie store are dynamic and uncached.
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy is responsible for refreshing the session.
        }
      },
    },
  });
}
