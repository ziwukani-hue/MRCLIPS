import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/session";
import { validatePublicHostname } from "@/lib/video-import/security";


const MAX_FILE_SIZE = 500 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  ".mp4",
  ".mov",
  ".webm",
  ".mkv",
  ".mpeg",
  ".mpg",
]);

function validateVideoUrl(value: string): URL | null {
  try {
    const url = new URL(value);

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    const extension = url.pathname
      .slice(url.pathname.lastIndexOf("."))
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before importing a video." },
      { status: 401 },
    );
  }

  return NextResponse.json(
    {
      success: false,
      message: "Secure video importing is not enabled yet.",
      maximumSize: MAX_FILE_SIZE,
    },
    { status: 501 },
  );
}