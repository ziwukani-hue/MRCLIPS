import { SectionPlaceholder } from "@/components/site/section-placeholder";
import { requireUser } from "@/features/auth/session";

export default async function SettingsPage() {
  await requireUser("/settings");
  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Settings</h1>
      <p className="mt-1 text-muted">Workspace and account preferences.</p>
      <div className="mt-6">
        <SectionPlaceholder
          title="Settings"
          description="Settings management will be added in a later stage."
        />
      </div>
    </div>
  );
}
