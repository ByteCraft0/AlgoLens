/**
 * @file frameBuilder.js
 * Deterministic Immutable Frame Builder with explicit Frame-Budget & Truncation Reporting.
 */

import { ADVANCED_LIMITS } from './contracts.js';

export function createAdvancedFrameBuilder(algorithmId, studioMode, maxFrames = ADVANCED_LIMITS.MAX_FRAMES) {
  const frames = [];
  let traceTruncated = false;

  function pushFrame({
    message,
    codeLine = 1,
    snapshot = {},
    metrics = {},
    summary = null,
    forceFinal = false,
  }) {
    if (frames.length >= maxFrames && !forceFinal) {
      traceTruncated = true;
      return;
    }
    if (frames.length >= maxFrames && forceFinal) {
      traceTruncated = true;
      frames[frames.length - 1] = {
        step: frames.length - 1,
        algorithmId,
        studioMode,
        message,
        codeLine,
        snapshot,
        metrics: { ...metrics, traceTruncated },
        summary,
      };
      return;
    }
    frames.push({
      step: frames.length,
      algorithmId,
      studioMode,
      message,
      codeLine,
      snapshot,
      metrics: { ...metrics, traceTruncated },
      summary,
    });
  }

  return {
    pushFrame,
    isTruncated: () => traceTruncated,
    getFrames: () => frames,
  };
}
