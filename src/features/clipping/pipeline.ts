import type { ClipPipelineInput, ClipPipelineResult } from "./types";

/**
 * Stub for the clipping pipeline (AI detection, captions, cropping,
 * scoring, editing). The real implementations will be wired up in a later
 * stage; for now this returns a well-shaped, empty result so the rest of
 * the app can be built on top of the pipeline contract.
 */
export function createClipPipeline(input: ClipPipelineInput): ClipPipelineResult {
  return {
    clip: {
      id: `clip_${input.sourceVideoId}`,
      sourceVideoId: input.sourceVideoId,
      title: input.title,
      startTime: 0,
      endTime: 0,
      duration: 0,
      status: "draft",
      score: null,
      createdAt: new Date().toISOString(),
    },
    captions: [],
    crop: null,
    score: null,
    edits: [],
    stages: {
      detect: false,
      caption: false,
      crop: false,
      score: false,
      edit: false,
    },
  };
}
