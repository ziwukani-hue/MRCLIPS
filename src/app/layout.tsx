import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MRCLIPS",
    template: "%s | MRCLIPS",
  },
  description:
    "MRCLIPS — AI-powered video clipping, captions, cropping, scoring and social publishing.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-full bg-bg text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
