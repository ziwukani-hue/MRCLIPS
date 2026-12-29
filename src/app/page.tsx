import { AppHeader } from "@/components/site/app-header";
import { LinkButton } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    title: "AI clip detection",
    description:
      "Automatically find the best moments in long videos with smart scene and action detection.",
  },
  {
    title: "Auto captions",
    description:
      "Generate word-level captions with speaker and timing info, ready for any platform.",
  },
  {
    title: "Smart cropping",
    description:
      "Preserve the action while trimming dead space, with manual override options.",
  },
  {
    title: "Clip scoring",
    description:
      "Score every clip by quality and predicted engagement before publishing.",
  },
  {
    title: "Video editing",
    description:
      "Apply trims, crops, speed changes and transitions with a simple timeline editor.",
  },
  {
    title: "Social publishing",
    description:
      "Connect accounts and schedule posts across YouTube, Instagram, TikTok and X.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <AppHeader />

      <main className="flex flex-1 flex-col">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-24 text-center sm:py-32">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Clip. Caption. Publish.
          </h1>
          <p className="text-lg text-muted">
            MRCLIPS turns long videos into ready-to-publish clips — with
            automatic captions, smart cropping, scoring and social
            scheduling.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <LinkButton size="lg" href="/auth/signup">
              Get started
            </LinkButton>
            <LinkButton size="lg" variant="secondary" href="/dashboard">
              View dashboard
            </LinkButton>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title}>
                <CardHeader>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
          <Card>
            <CardContent className="flex flex-col items-center gap-4 text-center">
              <h2 className="text-2xl font-semibold">
                Ready to automate your clips?
              </h2>
              <p className="max-w-md text-muted">
                Sign in and connect your first video source to start
                clipping and publishing automatically.
              </p>
              <LinkButton size="lg" href="/auth">
                Sign in
              </LinkButton>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
