/**
 * @file frameBuilder.js
 * Immutable visualization frame builder for Phase 04 Trees & Hashing.
 */

import { createTreeSnapshot } from './nodeModel.js';
import { createEmptyTreeStats, TREE_LIMITS } from './contracts.js';

export function buildTreeFrame({
  stepIndex,
  algorithmId,
  operation,
  state,
  description,
  codeLine = 1,
  stats = createEmptyTreeStats(),
  nodeStates = {},
  edgeStates = {},
  visitOrder = {},
  output = [],
  queueIds = [],
  recursionStack = [],
  activeIndices = [],
  matchedIndices = [],
  rotationInfo = null,
  pointerLabels = {},
  extra = {},
}) {
  return {
    stepIndex,
    algorithmId,
    operation,
    description,
    codeLine,
    stats: { ...stats },
    snapshot: createTreeSnapshot(state, {
      nodeStates,
      edgeStates,
      visitOrder,
      output,
      queueIds,
      recursionStack,
      activeIndices,
      matchedIndices,
      rotationInfo,
      pointerLabels,
    }),
    ...extra,
  };
}

export function capFrames(frames) {
  if (frames.length <= TREE_LIMITS.MAX_FRAMES_PER_OP) return frames;
  return frames.slice(0, TREE_LIMITS.MAX_FRAMES_PER_OP);
}
