import type { ComponentProps, HTMLAttributes } from "react";

export type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-card border border-border bg-surface p-4 shadow-sm ${className}`}
      {...props}
    />
  );
}

export type CardHeaderProps = HTMLAttributes<HTMLDivElement>;

export function CardHeader({ className = "", ...props }: CardHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-1 border-b border-border px-4 pt-4 pb-2 ${className}`}
      {...props}
    />
  );
}

export function CardTitle({ className = "", ...props }: ComponentProps<"h3">) {
  return (
    <h3 className={`font-semibold ${className}`} {...props} />
  );
}

export type CardContentProps = HTMLAttributes<HTMLDivElement>;

export function CardContent({ className = "", ...props }: CardContentProps) {
  return <div className={`px-4 pb-4 ${className}`} {...props} />;
}
