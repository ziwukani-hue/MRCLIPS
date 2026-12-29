# Supabase Auth setup

Step-by-step setup for the MRCLIPS email + password authentication, built on
Supabase Auth via `@supabase/ssr`.

The app only ever uses **public** credentials:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)

Never put a secret key (`sb_secret_...`, `service_role`, etc.) into any
`NEXT_PUBLIC_*` variable or into frontend code. They are not needed for
authentication and would let anyone bypass your database security rules.

## 1. Create a Supabase project

1. Go to <https://supabase.com> and sign in (GitHub, Google, etc.).
2. Click **New project**, pick a name (e.g. `mrclips`) and a database password,
   and choose a region.
3. Wait for the project to finish provisioning.

## 2. Copy the public credentials

1. Open your project dashboard.
2. Go to **Project Settings → API** (or use the **Connect** dialog).
3. Copy:
   - **Project URL** — e.g. `https://abcdefghij.supabase.co`
   - **Publishable key** (`sb_publishable_...`) or, in older projects, the
     **anon public** key (`eyJ...`)

Do not copy the secret key (`sb_secret_...` / `service_role`).

## 3. Configure the email provider and redirect URLs

1. Open **Authentication → Providers → Email**. The built-in Email provider is
   enabled by default. Leave it on.
   - Supabase's built-in email sender is fine for local testing but is rate
     limited and not meant for production. Before launch, configure custom
     SMTP under **Authentication → Emails → SMTP Settings** (Resend, SendGrid,
     Postmark, etc.).
2. Open **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` for local development. Change it to
     your production URL when you deploy.
   - **Redirect URLs** — add these (exact URLs, no wildcard needed):
     - `http://localhost:3000/auth/callback`
     - `https://your-production-domain.com/auth/callback` (replace with your
       real domain when you deploy)
   - If you run the app on another port or preview domain, add its callback URL
     too. The app requests exactly `<origin>/auth/callback` as the email
     confirmation redirect, so the site URL / redirect list and the origin the
     app runs on must line up.
3. Decide how **Confirm email** should behave (under **Authentication →
   Providers → Email** / **Sign In / Providers**):
   - **Enabled** (Supabase default): sign-up creates an unconfirmed account and
     sends a confirmation email. The user clicks the link, lands on
     `/auth/callback`, and can then sign in. Trying to sign in before
     confirming shows a friendly "confirm your email" message.
   - **Disabled**: sign-up immediately creates a session and sends the user
     straight to the dashboard (or their `next` page).

   Both modes are supported. The app shows a neutral "check your email" message
   when a session is not returned, so it never reveals whether an email is
   already registered.

## 4. Configure the app environment

Copy `.env.example` to `.env.local` (git ignores `.env*` files) and fill in:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
# Optional, recommended in production:
# NEXT_PUBLIC_SITE_URL=https://your-production-domain.com
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL from step 2. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Publishable key or legacy anon key from step 2. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Accepted alias for `NEXT_PUBLIC_SUPABASE_ANON_KEY`. |
| `NEXT_PUBLIC_SITE_URL` | No | Public origin (no trailing slash) used to build the email confirmation link. Defaults to the current request origin. It must be an origin that is allowed in your Redirect URLs. |

Notes:

- Restart the dev server after changing `.env.local`.
- `NEXT_PUBLIC_*` values are inlined at build time. Set them in your hosting
  provider / CI environment **before** `npm run build` (and in the runtime
  environment for `next start`).
- If Supabase is not configured, the app still builds and runs: `/auth` and
  `/auth/signup` show a configuration notice with disabled forms, and
  protected pages keep redirecting to `/auth`.

## 5. Run the app

```bash
npm run dev
```

On this Windows machine, if `npm.cmd` is blocked by execution policy, run it
through Node instead:

```powershell
node 'C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js' run dev
```

Open <http://localhost:3000/auth> (sign in) or
<http://localhost:3000/auth/signup> (create account).

## 6. Verify the setup

Check each of these once your real credentials are in place:

1. `/auth` and `/auth/signup` load without the "Authentication isn't
   configured yet" notice and the inputs are enabled.
2. Signed out, visiting `/dashboard` (or any other private route such as
   `/projects`, `/settings`, `/profile`) redirects to
   `/auth?next=<encoded path>`. After signing in you land on that original
   path.
3. **Create account**:
   - With **Confirm email** enabled: you see the "check your email" message, a
     confirmation email arrives, and opening its link in the same browser
     lands on `/auth/callback` then the dashboard. Clicking it in a different
     browser shows the callback error message (the PKCE verifier is stored in
     the browser that signed up), so open it where you signed up.
   - With **Confirm email** disabled: you are signed in immediately and
     redirected to the dashboard (or `next`).
4. **Sign in** with a wrong password shows "Incorrect email or password".
   Signing in with the right password lands on `/dashboard`.
5. While signed in, the sidebar shows your email/name and a **Sign out**
   button. Visiting `/auth` or `/auth/signup` redirects you to `/dashboard`.
6. **Sign out** returns you to `/auth?signedOut=1`; visiting `/dashboard` after
   that redirects back to `/auth`.
7. Finally, reload a protected page after a few minutes to confirm the session
   refreshes without signing you out.

## Troubleshooting

- **"Authentication isn't configured yet" notice** — one of the two required
  variables is missing, misspelled, or not a valid `http(s)` URL. Fix
  `.env.local` and restart the dev server. For production builds, rebuild with
  the variables present.
- **Confirmation email never arrives** — check spam, check **Logs → Auth** in
  the Supabase dashboard, and check the built-in email rate limit. Configure
  custom SMTP for reliable delivery.
- **Callback shows "We couldn't confirm your email link"** — the link expired
  or was already used, it was opened in a different browser than the one that
  signed up, or `http://localhost:3000/auth/callback` is not in **Redirect
  URLs**. If your account is confirmed you can just sign in; otherwise sign up
  again for a fresh link.
- **Confirmation link redirects to the wrong host/port** — make sure **Site
  URL**, the **Redirect URLs** entry, and `NEXT_PUBLIC_SITE_URL` (if set) all
  use the origin you are actually visiting.
- **"Invalid API key" / auth requests fail** — the Project URL and key must
  come from the same Supabase project. Re-copy them from **Project Settings →
  API**.
- **Signed out right after signing in on a deployment** — set the production
  URL in **Site URL** / **Redirect URLs**, set `NEXT_PUBLIC_SITE_URL`, make
  sure the site is served over HTTPS, and rebuild so the public env values are
  embedded.

## How the app uses Supabase Auth

- `src/proxy.ts` (the Next.js 16 *proxy* convention) runs before matched
  requests. It calls `updateSession()` in `src/lib/supabase/proxy.ts`, which
  refreshes the session cookies, verifies the JWT claims, and forwards any
  refreshed cookies and no-cache headers onto redirect responses.
- Protected routes (everything under `src/app/(dashboard)/`) redirect
  unauthenticated visitors to `/auth?next=<path>` (query string preserved).
  Authenticated visitors on `/`, `/auth` or `/auth/signup` are redirected to
  the dashboard or a sanitized `next` destination (only private app paths are
  accepted, so `next` cannot be used as an open redirect).
- The dashboard layout and every dashboard page also call `requireUser()` from
  `src/features/auth/session.ts`, so the session is verified again close to
  where data would be used (deduplicated per request via React `cache`).
- Sign in, create account and sign out run as Server Actions in
  `src/features/auth/actions.ts`. Input is validated on the server, and
  Supabase errors are mapped to friendly messages in
  `src/features/auth/errors.ts`.
- The email confirmation handler is `src/app/auth/callback/route.ts`. It
  handles both `?code=...` (PKCE, used by the default flow) and
  `?token_hash=...&type=...` (custom email templates). Invalid or expired
  links redirect to `/auth?error=callback`, which shows an error message.
- `src/lib/supabase/server.ts` exposes `createSupabaseServerClient()`
  (cookie-backed, for Server Components, Server Actions and Route Handlers);
  `src/lib/supabase/client.ts` exposes `createSupabaseBrowserClient()`
  (cookie-backed, for future client-side Supabase usage).
- Session cookies are managed by `@supabase/ssr`; tokens are never stored in
  `localStorage` and secrets never reach the browser.

## Security notes

- Only the publishable/anon key is exposed to the browser. The `service_role`
  / `sb_secret_...` key must never be added to the app.
- Passwords are sent only to Supabase Auth and are never logged or stored by
  the app.
- Sign-in and sign-up errors are deliberately generic where needed (wrong
  password vs. unknown email, duplicate sign-up) to avoid account enumeration.
- Remember to configure Row Level Security on any tables you add later; the
  anon key is public by design.
