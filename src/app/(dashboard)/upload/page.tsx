
import { requireUser } from "@/features/auth/session";
import { VideoUploader } from "@/features/videos/components/video-uploader";
export const instant = false;
export default async function UploadPage() {
  await requireUser("/upload");

  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Upload Videos</h1>
      <p className="mt-1 text-muted">
        Upload long videos to analyze and prepare clips.
      </p>

      <VideoUploader />
    </div>
  );
}
