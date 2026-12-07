/**
 * @file frameBuilder.js
 * Deterministic, bounded frame builder for Data Structure visualization.
 */

import { DS_LIMITS, createEmptyDSStats } from './contracts.js';
import { createVisualSnapshot } from './nodeModel.js';

export class DSFrameBuilder {
  constructor(mode, maxFrames = DS_LIMITS.MAX_FRAMES_PER_OP) {
    this.mode = mode;
    this.maxFrames = maxFrames;
    this.frames = [];
    this.stats = createEmptyDSStats();
  }

  push({
    linkedState = null,
    arrayState = null,
    twoStackState = null,
    expressionState = null,
    highlights = {},
    pointerLabels = {},
    intermediate = false,
    memoryChanges = [],
    detachedNodes = [],
    deletedNodes = [],
    description = '',
    activeLine = null,
    result = null,
  }) {
    if (this.frames.length >= this.maxFrames) {
      return;
    }
    const snapshot = createVisualSnapshot({
      mode: this.mode,
      linkedState,
      arrayState,
      twoStackState,
      expressionState,
      highlights,
      pointerLabels,
      intermediate,
      memoryChanges,
      detachedNodes,
      deletedNodes,
    });

    this.frames.push(
      Object.freeze({
        stepIndex: this.frames.length,
        description,
        activeLine,
        intermediate,
        stats: Object.freeze({ ...this.stats }),
        snapshot,
        result,
      })
    );
  }

  getFrames() {
    return this.frames;
  }
}
