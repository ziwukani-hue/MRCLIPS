/**
 * Route helpers shared by the proxy, auth pages and Server Actions.
 * Safe to import from both client and server code (no secrets).
 */

export const DEFAULT_AUTHENTICATED_PATH = "/dashboard";

/** Every route in the (dashboard) route group. Keep this in sync with src/app/(dashboard). */
export const PROTECTED_ROUTE_PREFIXES = [
  "/dashboard",
  "/projects",
  "/upload",
  "/clipper",
  "/clips",
  "/editor",
  "/captions",
  "/social",
  "/calendar",
  "/queue",
  "/settings",
  "/profile",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Sign-in and sign-up entry pages, where signed-in visitors are sent onward. */
export function isAuthEntryPath(pathname: string): boolean {
  return pathname === "/auth" || pathname === "/auth/signup";
}

/**
 * Returns a safe, same-origin path to redirect to after authentication.
 * Only protected app routes are accepted, which prevents open redirects and
 * redirect loops back into the auth pages or the callback handler.
 */
export function getSafeRedirectPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_AUTHENTICATED_PATH,
): string {
  if (typeof value !== "string") return fallback;
  const candidate = value.trim();
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return fallback;

  let decoded = candidate;
  try {
    decoded = decodeURIComponent(candidate);
  } catch {
    return fallback;
  }
  if (decoded.startsWith("//") || decoded.includes("\\")) return fallback;

  try {
    const url = new URL(candidate, "http://mrclips.invalid");
    if (url.origin !== "http://mrclips.invalid") return fallback;
    if (!isProtectedPath(url.pathname)) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
