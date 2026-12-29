import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SectionPlaceholderProps {
  title: string;
  description?: string;
}

export function SectionPlaceholder({
  title,
  description,
}: SectionPlaceholderProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted">
          {description ??
            "This section is part of the MRCLIPS foundation and will be implemented in a later stage."}
        </p>
      </CardContent>
    </Card>
  );
}
