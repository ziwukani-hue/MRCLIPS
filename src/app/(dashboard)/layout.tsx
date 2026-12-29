import type { ReactNode } from "react";
import { DashboardSidebar } from "@/components/site/dashboard-sidebar";
import { requireUser } from "@/features/auth/session";

// Auth is checked on every request, so this layout is allowed to block.
export const instant = false;

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <DashboardSidebar userEmail={user.email} userName={user.displayName} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
