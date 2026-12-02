/**
 * @file recursionUtils.js
 * Reusable immutable snapshot builders for recursive execution frames.
 * Designed to support Merge Sort, Quick Sort, tree traversals, and backtracking
 * without relying on mutable global state during forward/backward playback.
 */

/**
 * Create a fresh, immutable-ready snapshot of an active call stack.
 * @param {import('./types.js').RecursiveCallFrame[]} stack
 * @returns {import('./types.js').RecursiveCallFrame[]}
 */
export function cloneCallStack(stack) {
  return stack.map((frame) => ({
    ...frame,
    locals: frame.locals ? { ...frame.locals } : {},
  }));
}

/**
 * Create a fresh, immutable-ready snapshot of a recursion tree.
 * @param {string|null} rootId
 * @param {import('./types.js').RecursionTreeNode[]} nodes
 * @returns {{ rootId: string|null, nodes: import('./types.js').RecursionTreeNode[] }}
 */
export function cloneRecursionTree(rootId, nodes) {
  return {
    rootId,
    nodes: nodes.map((node) => ({
      ...node,
      childIds: [...node.childIds],
      values: [...node.values],
      tags: node.tags ? [...node.tags] : null,
    })),
  };
}

/**
 * Create a fresh, immutable-ready snapshot of auxiliary buffer state.
 * @param {import('./types.js').AuxiliaryBufferState|null} aux
 * @returns {import('./types.js').AuxiliaryBufferState|null}
 */
export function cloneAuxiliaryState(aux) {
  if (!aux) return null;
  return {
    ...aux,
    leftBounds: [...aux.leftBounds],
    rightBounds: [...aux.rightBounds],
    leftArray: aux.leftArray.map((item) => ({ ...item })),
    rightArray: aux.rightArray.map((item) => ({ ...item })),
    pointers: { ...aux.pointers },
    activeCopyTarget: aux.activeCopyTarget ? { ...aux.activeCopyTarget } : null,
    activeWriteTarget: aux.activeWriteTarget ? { ...aux.activeWriteTarget } : null,
  };
}

/**
 * Create a fresh, immutable-ready snapshot of partition metadata.
 * @param {import('./types.js').PartitionState|null} partition
 * @returns {import('./types.js').PartitionState|null}
 */
export function clonePartitionState(partition) {
  if (!partition) return null;
  return {
    ...partition,
    comparison: partition.comparison ? { ...partition.comparison } : null,
    crossingCheck: partition.crossingCheck ? { ...partition.crossingCheck } : null,
    activeSwap: partition.activeSwap ? { ...partition.activeSwap } : null,
    finalizedPivotIndices: Array.isArray(partition.finalizedPivotIndices)
      ? [...partition.finalizedPivotIndices]
      : [],
  };
}
