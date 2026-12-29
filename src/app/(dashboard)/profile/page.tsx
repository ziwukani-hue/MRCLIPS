import { SectionPlaceholder } from "@/components/site/section-placeholder";
import { requireUser } from "@/features/auth/session";

export default async function ProfilePage() {
  await requireUser("/profile");
  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Account Profile</h1>
      <p className="mt-1 text-muted">Your account details.</p>
      <div className="mt-6">
        <SectionPlaceholder
          title="Account Profile"
          description="Profile management will be added in a later stage."
        />
      </div>
    </div>
  );
}
