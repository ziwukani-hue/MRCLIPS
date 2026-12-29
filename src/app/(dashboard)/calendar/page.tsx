import { SectionPlaceholder } from "@/components/site/section-placeholder";
import { requireUser } from "@/features/auth/session";

export default async function CalendarPage() {
  await requireUser("/calendar");
  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Content Calendar</h1>
      <p className="mt-1 text-muted">Plan posts across platforms.</p>
      <div className="mt-6">
        <SectionPlaceholder
          title="Content Calendar"
          description="A visual content calendar will be added in a later stage."
        />
      </div>
    </div>
  );
}
