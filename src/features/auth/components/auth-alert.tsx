import type { ReactNode } from "react";

type AuthAlertTone = "error" | "success" | "info" | "warning";

const TONE_STYLES: Record<AuthAlertTone, string> = {
  error: "border-rose-400/35 bg-rose-500/10 text-rose-100",
  success: "border-emerald-400/35 bg-emerald-500/10 text-emerald-100",
  info: "border-sky-400/35 bg-sky-500/10 text-sky-100",
  warning: "border-amber-400/35 bg-amber-500/10 text-amber-100",
};

export function AuthAlert({
  tone,
  children,
}: {
  tone: AuthAlertTone;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${TONE_STYLES[tone]}`}
    >
      {children}
    </div>
  );
}
