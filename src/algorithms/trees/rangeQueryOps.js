/**
 * @file rangeQueryOps.js
 * Genuine Segment Tree (range sum + point update) and Fenwick Tree / BIT (i & -i)
 * using zero-based public indices and safe integer arithmetic.
 */

import {
  TREE_LIMITS,
  TreeNodeVisualState,
  TreeOperationType,
  createEmptyTreeStats,
  createTreeOperationResult,
  isValidInt32,
} from './contracts.js';
import { cloneTreeState, createTreeNode } from './nodeModel.js';
import { buildTreeFrame, capFrames } from './frameBuilder.js';

function pushFrame(frames, params) {
  frames.push(buildTreeFrame({ stepIndex: frames.length, ...params }));
}

// ============================================================================
// Segment Tree
// ============================================================================

export function buildInitialSegmentTreeState(values = [2, 5, 1, 4, 9, 3]) {
  const arr = values.slice(0, TREE_LIMITS.MAX_SEGMENT_ARRAY).map(Number);
  const nodes = new Map();
  if (arr.length === 0) {
    return { kind: 'segment-tree', nodes, rootId: null, array: [], size: 0, nextNumericId: 1 };
  }

  let nextId = 1;
  const build = (l, r, parentId = null) => {
    const idNum = nextId++;
    const node = createTreeNode(idNum, 0, { parentId, rangeL: l, rangeR: r });
    nodes.set(node.id, node);
    if (l === r) {
      node.value = arr[l];
      node.subtreeSum = arr[l];
      return node.id;
    }
    const mid = Math.floor((l + r) / 2);
    node.leftId = build(l, mid, node.id);
    node.rightId = build(mid + 1, r, node.id);
    node.subtreeSum = nodes.get(node.leftId).subtreeSum + nodes.get(node.rightId).subtreeSum;
    node.value = node.subtreeSum;
    return node.id;
  };

  const rootId = build(0, arr.length - 1, null);
  return {
    kind: 'segment-tree',
    nodes,
    rootId,
    array: arr,
    size: nodes.size,
    nextNumericId: nextId,
  };
}

export function runSegmentRangeQuery(state, ql, qr, algorithmId = 'segment-tree') {
  const n = state.array?.length || 0;
  const l = Number(ql);
  const r = Number(qr);
  if (n === 0 || !Number.isInteger(l) || !Number.isInteger(r) || l < 0 || r >= n || l > r) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.RANGE_QUERY,
        error: `Invalid query range [${ql}, ${qr}] for array of length ${n}.`,
      }),
    };
  }

  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};
  const edgeStates = {};

  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.RANGE_QUERY,
    state,
    description: `Querying sum over inclusive range [${l}, ${r}].`,
    codeLine: 1,
    stats,
  });

  const query = (nodeId) => {
    if (!nodeId) return 0;
    const node = state.nodes.get(nodeId);
    stats.nodeVisits += 1;

    if (node.rangeR < l || node.rangeL > r) {
      nodeStates[nodeId] = TreeNodeVisualState.VISITED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.RANGE_QUERY,
        state,
        description: `Segment [${node.rangeL}, ${node.rangeR}] does not overlap [${l}, ${r}] → return 0.`,
        codeLine: 3,
        stats,
        nodeStates,
        edgeStates,
      });
      return 0;
    }

    if (l <= node.rangeL && node.rangeR <= r) {
      nodeStates[nodeId] = TreeNodeVisualState.MATCHED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.RANGE_QUERY,
        state,
        description: `Segment [${node.rangeL}, ${node.rangeR}] fully covered → contribute ${node.subtreeSum}.`,
        codeLine: 4,
        stats,
        nodeStates,
        edgeStates,
      });
      return node.subtreeSum;
    }

    nodeStates[nodeId] = TreeNodeVisualState.CURRENT;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.RANGE_QUERY,
      state,
      description: `Segment [${node.rangeL}, ${node.rangeR}] partially overlaps [${l}, ${r}] → recurse children.`,
      codeLine: 6,
      stats,
      nodeStates,
      edgeStates,
    });

    if (node.leftId) edgeStates[`${nodeId}->${node.leftId}`] = 'active';
    if (node.rightId) edgeStates[`${nodeId}->${node.rightId}`] = 'active';
    return query(node.leftId) + query(node.rightId);
  };

  const sum = query(state.rootId);
  pushFrame(frames, {
    algorithmId,
    operation: TreeOperationType.RANGE_QUERY,
    state,
    description: `Range sum [${l}, ${r}] = ${sum}.`,
    codeLine: 8,
    stats,
    nodeStates,
    edgeStates,
    output: [sum],
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.RANGE_QUERY,
      value: sum,
      output: [sum],
      message: `Sum[${l}..${r}] = ${sum}`,
      stats,
    }),
  };
}

export function runSegmentPointUpdate(prevState, rawIdx, rawVal, algorithmId = 'segment-tree') {
  const n = prevState.array?.length || 0;
  const idx = Number(rawIdx);
  const val = Number(rawVal);
  if (!Number.isInteger(idx) || idx < 0 || idx >= n || !isValidInt32(val)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.POINT_UPDATE,
        error: `Invalid index ${rawIdx} or value ${rawVal}.`,
      }),
    };
  }

  const state = cloneTreeState(prevState);
  state.array[idx] = val;
  const frames = [];
  const stats = createEmptyTreeStats();
  const nodeStates = {};

  const update = (nodeId) => {
    const node = state.nodes.get(nodeId);
    stats.nodeVisits += 1;
    if (node.rangeL === node.rangeR) {
      node.value = val;
      node.subtreeSum = val;
      nodeStates[nodeId] = TreeNodeVisualState.INSERTED;
      pushFrame(frames, {
        algorithmId,
        operation: TreeOperationType.POINT_UPDATE,
        state,
        description: `Updated leaf [${idx}, ${idx}] to ${val}.`,
        codeLine: 3,
        stats,
        nodeStates,
        activeIndices: [idx],
      });
      return;
    }
    const mid = Math.floor((node.rangeL + node.rangeR) / 2);
    if (idx <= mid) update(node.leftId);
    else update(node.rightId);
    node.subtreeSum = state.nodes.get(node.leftId).subtreeSum + state.nodes.get(node.rightId).subtreeSum;
    node.value = node.subtreeSum;
    nodeStates[nodeId] = TreeNodeVisualState.COMPLETED;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.POINT_UPDATE,
      state,
      description: `Recomputed ancestor [${node.rangeL}, ${node.rangeR}] sum = ${node.subtreeSum}.`,
      codeLine: 6,
      stats,
      nodeStates,
      activeIndices: [idx],
    });
  };

  update(state.rootId);

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.POINT_UPDATE,
      value: val,
      message: `Updated index ${idx} to ${val}.`,
      stats,
    }),
  };
}

// ============================================================================
// Fenwick Tree (Binary Indexed Tree)
// ============================================================================

export function buildInitialFenwickState(values = [3, 2, -1, 6, 5, 4, -3, 3]) {
  const arr = values.slice(0, TREE_LIMITS.MAX_FENWICK_ARRAY).map(Number);
  const bit = new Array(arr.length + 1).fill(0);
  for (let i = 0; i < arr.length; i += 1) {
    let idx = i + 1;
    while (idx <= arr.length) {
      bit[idx] += arr[i];
      idx += idx & -idx;
    }
  }
  return {
    kind: 'fenwick-tree',
    nodes: new Map(),
    rootId: null,
    array: arr,
    auxArray: bit,
    size: arr.length,
  };
}

export function runFenwickPrefixQuery(state, rawIdx, algorithmId = 'fenwick-tree') {
  const n = state.array?.length || 0;
  const idx0 = Number(rawIdx);
  if (!Number.isInteger(idx0) || idx0 < 0 || idx0 >= n) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.PREFIX_QUERY,
        error: `Invalid index ${rawIdx} for length ${n}.`,
      }),
    };
  }

  const frames = [];
  const stats = createEmptyTreeStats();
  let sum = 0;
  let i = idx0 + 1;

  while (i > 0) {
    const lsb = i & -i;
    sum += state.auxArray[i];
    stats.nodeVisits += 1;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.PREFIX_QUERY,
      state,
      description: `BIT[${i}] = ${state.auxArray[i]} (i & -i = ${lsb}) → running sum = ${sum}.`,
      codeLine: 4,
      stats,
      activeIndices: [i],
      output: [sum],
    });
    i -= lsb;
  }

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.PREFIX_QUERY,
      value: sum,
      output: [sum],
      message: `PrefixSum(0..${idx0}) = ${sum}`,
      stats,
    }),
  };
}

export function runFenwickRangeQuery(state, ql, qr, algorithmId = 'fenwick-tree') {
  const n = state.array?.length || 0;
  const l = Number(ql);
  const r = Number(qr);
  if (!Number.isInteger(l) || !Number.isInteger(r) || l < 0 || r >= n || l > r) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.RANGE_QUERY,
        error: `Invalid range [${ql}, ${qr}] for length ${n}.`,
      }),
    };
  }

  const rightRes = runFenwickPrefixQuery(state, r, algorithmId);
  const leftRes = l > 0 ? runFenwickPrefixQuery(state, l - 1, algorithmId) : null;
  const total = rightRes.result.value - (leftRes ? leftRes.result.value : 0);

  const combinedFrames = [
    ...rightRes.frames,
    ...(leftRes ? leftRes.frames : []),
    buildTreeFrame({
      stepIndex: 0,
      algorithmId,
      operation: TreeOperationType.RANGE_QUERY,
      state,
      description: `RangeSum(${l}..${r}) = Prefix(${r}) - Prefix(${l - 1}) = ${total}.`,
      codeLine: 6,
      stats: rightRes.result.stats,
      output: [total],
    }),
  ].map((f, idx) => ({ ...f, stepIndex: idx }));

  return {
    frames: capFrames(combinedFrames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.RANGE_QUERY,
      value: total,
      output: [total],
      message: `RangeSum(${l}..${r}) = ${total}`,
      stats: rightRes.result.stats,
    }),
  };
}

export function runFenwickPointUpdate(prevState, rawIdx, rawDelta, algorithmId = 'fenwick-tree') {
  const n = prevState.array?.length || 0;
  const idx0 = Number(rawIdx);
  const delta = Number(rawDelta);
  if (!Number.isInteger(idx0) || idx0 < 0 || idx0 >= n || !isValidInt32(delta)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.POINT_UPDATE,
        error: `Invalid index ${rawIdx} or delta ${rawDelta}.`,
      }),
    };
  }

  const state = cloneTreeState(prevState);
  state.array[idx0] += delta;
  const frames = [];
  const stats = createEmptyTreeStats();
  let i = idx0 + 1;

  while (i <= n) {
    const lsb = i & -i;
    state.auxArray[i] += delta;
    stats.nodeVisits += 1;
    pushFrame(frames, {
      algorithmId,
      operation: TreeOperationType.POINT_UPDATE,
      state,
      description: `Add ${delta} to BIT[${i}] → ${state.auxArray[i]} (next: ${i} + (${i} & -${i}) = ${i + lsb}).`,
      codeLine: 4,
      stats,
      activeIndices: [i],
    });
    i += lsb;
  }

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.POINT_UPDATE,
      value: state.array[idx0],
      message: `Added ${delta} at index ${idx0}.`,
      stats,
    }),
  };
}
