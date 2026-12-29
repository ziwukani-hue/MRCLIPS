# MRCLIPS — Project Foundation

MRCLIPS is an AI-powered video clipping and social media automation SaaS.
This directory contains the **foundation**: project scaffold, original
branding, folder structure, Supabase Auth integration, and responsive
placeholder pages. The complete application will be built in a later stage.

## Stack

- Next.js (App Router) + TypeScript (this version uses the `proxy.ts`
  convention for what older docs call "middleware")
- Tailwind CSS v4 (via `@tailwindcss/turbopack`)
- ESLint (`eslint-config-next`)
- Supabase Auth via `@supabase/ssr` (cookie-based sessions)

## Authentication

The app includes a complete email + password auth flow:

- **Sign in** at `/auth`, **Create account** at `/auth/signup`
  (links between the two forms are built in).
- Sign out is available from the dashboard sidebar.
- Private pages (the `src/app/(dashboard)` route group) redirect
  unauthenticated visitors to `/auth?next=<path>`; authenticated visitors
  on `/auth` or `/auth/signup` are redirected to `/dashboard`.
- Supabase sessions are refreshed by the proxy on every matched request
  (`src/proxy.ts` → `updateSession` in `src/lib/supabase/proxy.ts`).
- Each dashboard page and the dashboard layout also call
  `requireUser()` (`src/features/auth/session.ts`) to re-verify the
  session close to the data.
- Sign in / create account / sign out run as server actions
  (`src/features/auth/actions.ts`). Email + password errors are mapped to
  friendly messages in `src/features/auth/errors.ts`.
- Email confirmation links are handled by the route handler in
  `src/app/auth/callback/route.ts`.

## Environment

Copy `.env.example` to `.env.local` (or `.env`) and fill in Supabase
credentials when you have them. Nothing is required for the foundation to build;
without credentials the auth forms are disabled and show a setup notice.

See [AUTH_SETUP.md](./AUTH_SETUP.md) for the full step-by-step Supabase
setup guide (project creation, public credentials, email provider, and
required environment variables).

Only the public values may be used in the frontend:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)
- optional `NEXT_PUBLIC_SITE_URL`

Never add a secret key (`sb_secret_...`, `service_role`) to any
`NEXT_PUBLIC_*` variable or to frontend code.

## Running locally

On this machine, `npm.cmd` is blocked by execution policy, so npm is invoked
through Node:

```
node 'C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js' run dev
```

(Or simply `npm run dev` in a normal shell.)

Other commands: `npm run build`, `npm run lint`.

## Folder structure

```
src/
  app/
    (dashboard)/            # Route group with the dashboard shell (sidebar layout)
      dashboard/page.tsx    # Overview
      projects/page.tsx
      upload/page.tsx
      clipper/page.tsx
      clips/page.tsx
      editor/page.tsx
      captions/page.tsx
      social/page.tsx
      calendar/page.tsx
      queue/page.tsx
      settings/page.tsx
      profile/page.tsx
    page.tsx               # Landing page
    auth/page.tsx           # Sign-in page (uses features/auth SignInForm)
    auth/signup/page.tsx   # Create-account page (uses features/auth SignUpForm)
    auth/callback/route.ts # Email confirmation callback
    globals.css             # Theme tokens (dark purple / pink)
    layout.tsx              # Root layout + MRCLIPS metadata
  components/
    ui/                    # Reusable UI primitives (Button, LinkButton, Card, Badge, Input, Logo)
    site/                  # AppHeader, DashboardSidebar, SectionPlaceholder
  features/
    auth/                  # Server actions, forms, validation, error mapping, session helpers
    clipping/              # Clip pipeline contract + stub (detect, caption, crop, score, edit)
    social/                # Social providers + account/publish stubs
  lib/
    auth/routes.ts         # Protected-route rules and safe redirect helpers
    env.ts                 # Env access + Supabase config validation
    types.ts               # Domain model types (User, Clip, Caption, Crop, Score, Edit, SocialAccount, PublishJob)
    supabase/              # Browser/server client factories, session refresh helper
  proxy.ts                 # Route guard + session refresh via updateSession
```

## Notes

- All branding, code, and assets are original (no Moggo.io code, names, or assets).
- No paid services are used.
- No real credentials are stored in the repository.
- The dashboard is responsive: the sidebar collapses to a horizontal nav on small screens.
