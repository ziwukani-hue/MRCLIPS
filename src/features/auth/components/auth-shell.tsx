import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

const HIGHLIGHTS = [
  "AI finds the strongest moments in long videos",
  "Word-level captions, smart crops and clip scores",
  "Publish to YouTube, Instagram, TikTok and X",
];

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/**
 * Shared layout for the sign-in and create-account pages.
 * Dark purple / pink MRCLIPS styling scoped to the auth screens.
 */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="auth-backdrop relative flex min-h-dvh flex-col overflow-hidden text-white">
      <div aria-hidden className="auth-grid pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-violet-600/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-pink-500/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-fuchsia-600/20 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70"
        >
          <Logo className="h-9 w-9 drop-shadow-[0_0_18px_rgba(236,72,153,0.45)]" />
          <span className="text-lg font-bold tracking-tight text-white">MRCLIPS</span>
        </Link>
        <Link
          href="/"
          className="text-sm text-white/60 transition-colors hover:text-white"
        >
          Back to home
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
        <div className="relative w-full max-w-4xl overflow-hidden rounded-[28px] border border-white/10 bg-[#0d061b]/85 shadow-[0_40px_120px_-30px_rgba(139,92,246,0.55)] backdrop-blur-xl">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-pink-400/80 to-transparent"
          />
          <div className="grid lg:grid-cols-[1.05fr_1fr]">
            <aside className="relative hidden overflow-hidden bg-[linear-gradient(155deg,#2e0a57_0%,#6d28d9_48%,#be185d_100%)] p-10 lg:flex lg:flex-col">
              <div
                aria-hidden
                className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/15"
              />
              <div
                aria-hidden
                className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-pink-400/25 blur-3xl"
              />
              <div
                aria-hidden
                className="absolute right-10 top-24 h-24 w-24 rounded-full bg-white/10 blur-xl"
              />

              <div className="relative flex h-full flex-col">
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-pink-100 backdrop-blur">
                  AI clipping studio
                </span>
                <h2 className="mt-6 max-w-xs text-3xl font-bold leading-tight tracking-tight text-white">
                  Turn long videos into scroll-stopping clips.
                </h2>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
                  MRCLIPS finds the best moments, adds captions, crops for every
                  platform and helps you publish on schedule.
                </p>

                <ul className="mt-8 space-y-3 text-sm text-white/90">
                  {HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span
                        aria-hidden
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pink-400/25 text-pink-100 ring-1 ring-pink-200/40"
                      >
                        <svg viewBox="0 0 20 20" fill="none" className="h-3 w-3" aria-hidden="true">
                          <path
                            d="M4.5 10.5l3.5 3.5 7.5-8"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>

                <p className="mt-auto pt-10 text-xs text-white/50">
                  Clip · Caption · Crop · Score · Publish
                </p>
              </div>
            </aside>

            <section className="p-6 sm:p-10">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{subtitle}</p>
              <div className="mt-7">{children}</div>
            </section>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-white/40">
        MRCLIPS — AI video clipping &amp; social publishing
      </footer>
    </div>
  );
}
