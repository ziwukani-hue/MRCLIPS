import { AuthAlert } from "./auth-alert";

export function AuthConfigNotice() {
  return (
    <AuthAlert tone="warning">
      Authentication is not configured yet. Add{" "}
      <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
      <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
      <code className="font-mono text-xs">.env.local</code>, then restart the dev
      server. See <code className="font-mono text-xs">AUTH_SETUP.md</code> for the
      full setup guide.
    </AuthAlert>
  );
}
