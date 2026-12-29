import type { SocialAccount, PublishJob } from "@/lib/types";

export const SOCIAL_PROVIDERS = ["youtube", "instagram", "tiktok", "x"] as const;

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

export interface ConnectAccountInput {
  provider: SocialProvider;
  handle: string;
}

/**
 * Stub for social account connections and the publishing scheduler.
 * Real OAuth/connection flows will be added in a later stage.
 */

export function listSocialAccounts(): SocialAccount[] {
  return [];
}

export function connectAccount(input: ConnectAccountInput): SocialAccount {
  return {
    id: `account_${input.handle}`,
    provider: input.provider,
    handle: input.handle,
    status: "pending",
    connectedAt: null,
  };
}

export function listPublishJobs(): PublishJob[] {
  return [];
}

export function schedulePublish(job: {
  clipId: string;
  accountId: string;
  scheduledAt: string;
}): PublishJob {
  return {
    id: `job_${job.clipId}_${job.accountId}`,
    clipId: job.clipId,
    accountId: job.accountId,
    status: "scheduled",
    scheduledAt: job.scheduledAt,
    publishedAt: null,
  };
}
