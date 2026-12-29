
import { requireUser } from "@/features/auth/session";
import { YouTubeStatus } from "@/features/social/components/youtube-status";

export const instant = false;

export default async function SocialPage() {
  await requireUser("/social");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          Social Accounts
        </h1>
        <p className="mt-1 text-muted">
          Manage your social accounts and publishing connections.
        </p>
      </div>

      <YouTubeStatus />

      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-semibold">More platforms</h2>
        <p className="mt-2 text-sm text-muted">
          Additional social platform integrations will be added
          in future MRCLIPS updates.
        </p>
      </div>
    </div>
  );
}
