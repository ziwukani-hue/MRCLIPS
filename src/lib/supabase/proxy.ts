/**
 * Session refresh used by the Next.js proxy.
 *
 * Keeps Supabase auth cookies fresh on every matched request and tells the
 * caller whether the request has a verified set of JWT claims. This is an
 * optimistic gate; pages and Server Actions verify the session again close to
 * the data through the auth session helpers.
 */
import { createServerClient } from "@supabase/ssr";
import type { JwtPayload } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";

export interface SessionUpdate {
  response: NextResponse;
  claims: JwtPayload | null;
}

export async function updateSession(request: NextRequest): Promise<SessionUpdate> {
  let supabaseResponse = NextResponse.next({ request });

  const env = getEnv();
  if (!isSupabaseConfigured(env) || !env.supabaseUrl || !env.supabaseAnonKey) {
    return { response: supabaseResponse, claims: null };
  }

  try {
    const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          supabaseResponse = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            supabaseResponse.cookies.set(name, value, options);
          }
          // Prevent a CDN or shared cache from storing a response containing
          // another user's refreshed auth cookies.
          if (headers) {
            for (const [key, value] of Object.entries(headers)) {
              supabaseResponse.headers.set(key, value);
            }
          }
        },
      },
    });

    // IMPORTANT: keep this call immediately after createServerClient and
    // return the latest `supabaseResponse` so refreshed cookies reach both
    // the browser and the Server Components rendering this request.
    // getClaims() validates the JWT and refreshes an expiring session.
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims) {
      return { response: supabaseResponse, claims: null };
    }
    return { response: supabaseResponse, claims: data.claims };
  } catch {
    return { response: NextResponse.next({ request }), claims: null };
  }
}
