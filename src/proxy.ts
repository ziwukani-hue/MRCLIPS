/**
 * Next.js 16 Proxy (the replacement for `middleware.ts`).
 *
 * 1. Refreshes the Supabase session cookies on every matched request through
 *    `updateSession` (src/lib/supabase/proxy.ts).
 * 2. Sends unauthenticated visitors on protected app routes to /auth, keeping
 *    the full requested path (including query string) in `next`.
 * 3. Sends authenticated visitors away from `/`, `/auth` and `/auth/signup` to
 *    the dashboard, or to a sanitized `next` destination.
 *
 * This is an optimistic gate. Protected layouts, pages and Server Actions
 * verify the session again through `requireUser()`.
 *
 * Route rules live in `src/lib/auth/routes.ts`.
 */
import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_AUTHENTICATED_PATH,
  getSafeRedirectPath,
  isAuthEntryPath,
  isProtectedPath,
} from "@/lib/auth/routes";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Copy refreshed auth cookies (and their cache headers) onto a redirect
 * response. Without this, a token refresh that happens on the same request as
 * a redirect would be lost and the user would appear signed out.
 */
function redirectWithSession(url: URL, sessionResponse: NextResponse): NextResponse {
  const redirectResponse = NextResponse.redirect(url);

  for (const cookie of sessionResponse.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  for (const headerName of ["cache-control", "expires", "pragma"]) {
    const headerValue = sessionResponse.headers.get(headerName);
    if (headerValue) {
      redirectResponse.headers.set(headerName, headerValue);
    }
  }

  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (!claims) {
    if (isProtectedPath(pathname)) {
      const signInUrl = new URL("/auth", request.url);
      signInUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      return redirectWithSession(signInUrl, response);
    }
    return response;
  }

  // Signed-in visitors landing on public entry pages go straight to the app.
  if (isAuthEntryPath(pathname) || pathname === "/") {
    const nextParam = request.nextUrl.searchParams.get("next");
    const destination = getSafeRedirectPath(nextParam, DEFAULT_AUTHENTICATED_PATH);
    const destinationUrl = new URL(destination, request.url);
    if (destinationUrl.origin === request.nextUrl.origin) {
      return redirectWithSession(destinationUrl, response);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api/videos|_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|webmanifest)$).*)",
  ],
};