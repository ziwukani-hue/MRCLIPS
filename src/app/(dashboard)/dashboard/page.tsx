import { Card, CardContent } from "@/components/ui/card";
const stats = [
  { label: "Clips", value: "0" },
  { label: "Accounts", value: "0" },
  { label: "Publish jobs", value: "0" },
];

export default async function DashboardOverviewPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Overview</h1>
        <p className="mt-1 text-muted">
          Everything happening in your MRCLIPS workspace at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent>
              <p className="text-sm text-muted">{stat.label}</p>
              <p className="text-3xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent>
          <p className="text-sm text-muted">
            Use the sidebar to explore the foundation sections: My Projects,
            Upload Videos, AI Clipper, My Clips, Video Editor, Captions,
            Social Accounts, Content Calendar, Publishing Queue, Settings
            and Account Profile.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
