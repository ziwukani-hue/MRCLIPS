/**
 * Domain model types for MRCLIPS.
 * These describe the data that will live in the Supabase database.
 */

export type ClipStatus = "draft" | "ready" | "published";

export interface User {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface Clip {
  id: string;
  sourceVideoId: string;
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
  status: ClipStatus;
  score: number | null;
  createdAt: string;
}

export interface Caption {
  id: string;
  clipId: string;
  text: string;
  startTime: number;
  endTime: number;
}

export interface CropRegion {
  id: string;
  clipId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ClipScore {
  id: string;
  clipId: string;
  quality: number;
  engagement: number;
  createdAt: string;
}

export type EditAction = "trim" | "crop" | "speed";

export interface EditRequest {
  id: string;
  clipId: string;
  action: EditAction;
  params: Record<string, number>;
  status: "pending" | "applied" | "rejected";
  createdAt: string;
}

export type SocialProvider = "youtube" | "instagram" | "tiktok" | "x";
export type ConnectionStatus = "connected" | "pending" | "error";

export interface SocialAccount {
  id: string;
  provider: SocialProvider;
  handle: string;
  status: ConnectionStatus;
  connectedAt: string | null;
}

export type PublishStatus = "scheduled" | "publishing" | "failed";

export interface PublishJob {
  id: string;
  clipId: string;
  accountId: string;
  status: PublishStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
}
