import type {
  Caption,
  Clip,
  ClipScore,
  CropRegion,
  EditRequest,
} from "@/lib/types";

/** Pipeline stages, in execution order. */
export const CLIP_STAGES = [
  "detect",
  "caption",
  "crop",
  "score",
  "edit",
] as const;

export type ClipStage = (typeof CLIP_STAGES)[number];

export interface ClipPipelineInput {
  sourceVideoId: string;
  title: string;
}

export interface ClipPipelineResult {
  clip: Clip;
  captions: Caption[];
  crop: CropRegion | null;
  score: ClipScore | null;
  edits: EditRequest[];
  stages: Record<ClipStage, boolean>;
}
