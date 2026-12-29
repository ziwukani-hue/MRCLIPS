"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "@/features/auth/actions";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/projects", label: "My Projects" },
  { href: "/upload", label: "Upload Videos" },
  { href: "/clipper", label: "AI Clipper" },
  { href: "/clips", label: "My Clips" },
  { href: "/editor", label: "Video Editor" },
  { href: "/captions", label: "Captions" },
  { href: "/social", label: "Social Accounts" },
  { href: "/calendar", label: "Content Calendar" },
  { href: "/queue", label: "Publishing Queue" },
  { href: "/settings", label: "Settings" },
  { href: "/profile", label: "Account Profile" },
];

interface DashboardSidebarProps {
  userEmail: string;
  userName?: string | null;
}

export function DashboardSidebar({
  userEmail,
  userName = null,
}: DashboardSidebarProps) {
  const pathname = usePathname() ?? "/";

  return (
    <aside className="flex w-full flex-col border-b border-border bg-[#0b1020] md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-b-0 md:border-r">
      <nav
        aria-label="Dashboard"
        className="flex flex-wrap gap-1 p-2 md:flex-1 md:flex-col md:gap-1 md:overflow-y-auto md:p-3"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-primary/15 text-primary"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-2 md:p-3">
        <div className="mb-2 hidden rounded-lg bg-white/[0.04] px-3 py-2 md:block">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Signed in as
          </p>
          <p
            className="mt-0.5 truncate text-sm font-medium text-slate-100"
            title={userEmail}
          >
            {userName || userEmail || "MRCLIPS user"}
          </p>
          {userName && userEmail ? (
            <p className="truncate text-xs text-slate-400" title={userEmail}>
              {userEmail}
            </p>
          ) : null}
        </div>

        <form action={signOutAction}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-pink-400/40 hover:bg-pink-500/10 hover:text-white md:justify-start"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
