/**
 * @file nodeModel.js
 * Deterministic tree node identities, simulated memory addresses, presets, and snapshot helpers.
 */

import { formatSimAddress } from '../dataStructures/nodeModel.js';
import { parseLevelOrderInput } from './contracts.js';

export { formatSimAddress };

export function createTreeNode(numericId, value, opts = {}) {
  return {
    numericId,
    id: `tnode-${numericId}`,
    address: formatSimAddress(numericId),
    value,
    leftId: opts.leftId ?? null,
    rightId: opts.rightId ?? null,
    parentId: opts.parentId ?? null,
    height: opts.height ?? 0,
    balanceFactor: opts.balanceFactor ?? 0,
    color: opts.color ?? 'BLACK',
    char: opts.char ?? null,
    isTerminal: Boolean(opts.isTerminal),
    children: opts.children ? { ...opts.children } : null,
    subtreeSum: opts.subtreeSum ?? null,
    rangeL: opts.rangeL ?? null,
    rangeR: opts.rangeR ?? null,
    index: opts.index ?? null,
  };
}

export function cloneTreeNodesMap(nodesMap) {
  const copy = new Map();
  for (const [id, node] of nodesMap.entries()) {
    copy.set(id, {
      ...node,
      children: node.children ? { ...node.children } : null,
    });
  }
  return copy;
}

export function cloneTreeState(state) {
  if (!state) return null;
  return {
    ...state,
    nodes: state.nodes ? cloneTreeNodesMap(state.nodes) : new Map(),
    array: state.array ? state.array.map((x) => (typeof x === 'object' && x !== null ? { ...x } : x)) : null,
    auxArray: state.auxArray ? [...state.auxArray] : null,
  };
}

/**
 * Build a binary tree state from validated level-order tokens (e.g. [50, 30, 70, 20, 40, null, 80]).
 */
export function buildBinaryTreeFromTokens(tokens = []) {
  const nodes = new Map();
  if (!tokens || tokens.length === 0 || tokens[0] === null) {
    return {
      kind: 'binary-tree',
      nodes,
      rootId: null,
      size: 0,
      nextNumericId: 1,
    };
  }

  let nextNumericId = 1;
  const root = createTreeNode(nextNumericId++, tokens[0]);
  nodes.set(root.id, root);

  const queue = [root.id];
  let idx = 1;
  while (queue.length > 0 && idx < tokens.length) {
    const parentId = queue.shift();
    const parent = nodes.get(parentId);

    if (idx < tokens.length) {
      const leftVal = tokens[idx++];
      if (leftVal !== null) {
        const leftNode = createTreeNode(nextNumericId++, leftVal, { parentId });
        nodes.set(leftNode.id, leftNode);
        parent.leftId = leftNode.id;
        queue.push(leftNode.id);
      }
    }

    if (idx < tokens.length) {
      const rightVal = tokens[idx++];
      if (rightVal !== null) {
        const rightNode = createTreeNode(nextNumericId++, rightVal, { parentId });
        nodes.set(rightNode.id, rightNode);
        parent.rightId = rightNode.id;
        queue.push(rightNode.id);
      }
    }
  }

  return {
    kind: 'binary-tree',
    nodes,
    rootId: root.id,
    size: nodes.size,
    nextNumericId,
  };
}

export function buildBinaryTreeFromString(input) {
  const parsed = parseLevelOrderInput(input);
  if (!parsed.ok) return parsed;
  return { ok: true, state: buildBinaryTreeFromTokens(parsed.tokens) };
}

/**
 * Generate deterministic seeded random binary tree tokens.
 */
export function generateSeededBinaryTreeTokens(seed = 42, count = 9) {
  let s = (seed >>> 0) || 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const targetCount = Math.max(1, Math.min(15, count));
  const vals = [];
  for (let i = 0; i < targetCount; i += 1) {
    vals.push(Math.floor(nextRand() * 90) + 10);
  }
  return vals;
}

export const BINARY_TREE_PRESETS = Object.freeze({
  default: [50, 30, 70, 20, 40, 60, 80],
  empty: [],
  single: [42],
  balanced: [50, 25, 75, 12, 37, 62, 88, 6, 18, 31, 43],
  'left-skewed': [50, 40, null, 30, null, 20, null, 10],
  'right-skewed': [10, null, 20, null, 30, null, 40, null, 50],
});

/**
 * Create an immutable visual snapshot of a tree state for frames.
 */
export function createTreeSnapshot(state, overrides = {}) {
  const nodesArray = [];
  if (state?.nodes) {
    for (const node of state.nodes.values()) {
      nodesArray.push({
        id: node.id,
        numericId: node.numericId,
        address: node.address,
        value: node.value,
        leftId: node.leftId,
        rightId: node.rightId,
        parentId: node.parentId,
        height: node.height,
        balanceFactor: node.balanceFactor,
        color: node.color,
        char: node.char,
        isTerminal: node.isTerminal,
        children: node.children ? { ...node.children } : null,
        subtreeSum: node.subtreeSum,
        rangeL: node.rangeL,
        rangeR: node.rangeR,
        index: node.index,
      });
    }
  }

  return {
    kind: state?.kind || 'binary-tree',
    rootId: state?.rootId || null,
    size: state?.size ?? nodesArray.length,
    nodes: nodesArray,
    array: state?.array ? state.array.map((x) => (typeof x === 'object' && x !== null ? { ...x } : x)) : null,
    auxArray: state?.auxArray ? [...state.auxArray] : null,
    nodeStates: overrides.nodeStates ? { ...overrides.nodeStates } : {},
    edgeStates: overrides.edgeStates ? { ...overrides.edgeStates } : {},
    visitOrder: overrides.visitOrder ? { ...overrides.visitOrder } : {},
    output: overrides.output ? [...overrides.output] : [],
    queueIds: overrides.queueIds ? [...overrides.queueIds] : [],
    recursionStack: overrides.recursionStack ? overrides.recursionStack.map((f) => ({ ...f })) : [],
    activeIndices: overrides.activeIndices ? [...overrides.activeIndices] : [],
    matchedIndices: overrides.matchedIndices ? [...overrides.matchedIndices] : [],
    rotationInfo: overrides.rotationInfo ? { ...overrides.rotationInfo } : null,
    pointerLabels: overrides.pointerLabels ? { ...overrides.pointerLabels } : {},
  };
}
