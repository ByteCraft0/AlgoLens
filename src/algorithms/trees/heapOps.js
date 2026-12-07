/**
 * @file heapOps.js
 * Genuine array-backed Min Heap, Max Heap, and Priority Queue (FIFO tie-breaking)
 * producing synchronized hierarchical tree nodes and array slots.
 */

import {
  TREE_LIMITS,
  TreeNodeVisualState,
  TreeOperationType,
  createEmptyTreeStats,
  createTreeOperationResult,
  isValidInt32,
} from './contracts.js';
import { createTreeNode } from './nodeModel.js';
import { buildTreeFrame, capFrames } from './frameBuilder.js';

function pushFrame(frames, params) {
  frames.push(buildTreeFrame({ stepIndex: frames.length, ...params }));
}

function compareHeapItems(a, b, isMin) {
  const pa = typeof a === 'object' ? a.priority : a;
  const pb = typeof b === 'object' ? b.priority : b;
  if (pa !== pb) {
    return isMin ? pa < pb : pa > pb;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    return a.seq < b.seq;
  }
  return false;
}

function syncHeapTreeFromArray(state) {
  const nodes = new Map();
  const arr = state.array || [];
  if (arr.length === 0) {
    return { ...state, nodes, rootId: null, size: 0 };
  }
  for (let i = 0; i < arr.length; i += 1) {
    const item = arr[i];
    const displayVal = typeof item === 'object' ? item.value : item;
    const node = createTreeNode(i + 1, displayVal, {
      index: i,
      parentId: i > 0 ? `tnode-${Math.floor((i - 1) / 2) + 1}` : null,
      leftId: 2 * i + 1 < arr.length ? `tnode-${2 * i + 2}` : null,
      rightId: 2 * i + 2 < arr.length ? `tnode-${2 * i + 3}` : null,
    });
    if (typeof item === 'object') {
      node.priority = item.priority;
      node.seq = item.seq;
    }
    nodes.set(node.id, node);
  }
  return {
    ...state,
    nodes,
    rootId: 'tnode-1',
    size: arr.length,
  };
}

export function buildInitialHeapState(values = [], kind = 'min-heap') {
  const isMin = kind !== 'max-heap';
  const isPQ = kind === 'priority-queue';
  let seq = 1;
  const arr = values.map((v) => {
    if (isPQ) {
      const val = typeof v === 'object' ? v.value : v;
      const prio = typeof v === 'object' ? v.priority : v;
      return { value: val, priority: prio, seq: seq++ };
    }
    return Number(v);
  });

  // Floyd's bottom-up heapify
  for (let i = Math.floor(arr.length / 2) - 1; i >= 0; i -= 1) {
    let idx = i;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let best = idx;
      if (left < arr.length && compareHeapItems(arr[left], arr[best], isMin)) best = left;
      if (right < arr.length && compareHeapItems(arr[right], arr[best], isMin)) best = right;
      if (best === idx) break;
      const tmp = arr[idx];
      arr[idx] = arr[best];
      arr[best] = tmp;
      idx = best;
    }
  }

  return syncHeapTreeFromArray({
    kind,
    isMin,
    isPQ,
    array: arr,
    nextSeq: seq,
    nodes: new Map(),
    rootId: null,
    size: arr.length,
  });
}

export function runHeapInsert(prevState, rawValue, rawPriority = null, algorithmId = 'min-heap') {
  const val = Number(rawValue);
  const prio = rawPriority !== null && rawPriority !== undefined ? Number(rawPriority) : val;
  if (!isValidInt32(val) || !isValidInt32(prio)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: prevState.isPQ ? TreeOperationType.ENQUEUE : TreeOperationType.INSERT,
        error: 'Value and priority must be 32-bit signed integers.',
      }),
    };
  }
  if ((prevState.array?.length || 0) >= TREE_LIMITS.MAX_HEAP_SIZE) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: prevState.isPQ ? TreeOperationType.ENQUEUE : TreeOperationType.INSERT,
        error: `Heap visualization limit reached (${TREE_LIMITS.MAX_HEAP_SIZE} elements).`,
      }),
    };
  }

  const isMin = prevState.isMin ?? (algorithmId !== 'max-heap');
  const isPQ = prevState.isPQ ?? (algorithmId === 'priority-queue');
  const arr = prevState.array ? prevState.array.map((x) => (typeof x === 'object' ? { ...x } : x)) : [];
  let nextSeq = prevState.nextSeq || 1;
  const newItem = isPQ ? { value: val, priority: prio, seq: nextSeq++ } : val;
  arr.push(newItem);

  let state = syncHeapTreeFromArray({ ...prevState, array: arr, nextSeq });
  const frames = [];
  const stats = createEmptyTreeStats();
  stats.allocations += 1;

  let idx = arr.length - 1;
  pushFrame(frames, {
    algorithmId,
    operation: isPQ ? TreeOperationType.ENQUEUE : TreeOperationType.INSERT,
    state,
    description: `Appended ${isPQ ? `${val} (prio=${prio})` : val} at index ${idx}.`,
    codeLine: 2,
    stats,
    nodeStates: { [`tnode-${idx + 1}`]: TreeNodeVisualState.INSERTED },
    activeIndices: [idx],
  });

  while (idx > 0) {
    const parentIdx = Math.floor((idx - 1) / 2);
    stats.comparisons += 1;
    if (compareHeapItems(arr[idx], arr[parentIdx], isMin)) {
      const tmp = arr[idx];
      arr[idx] = arr[parentIdx];
      arr[parentIdx] = tmp;
      stats.swaps += 1;
      state = syncHeapTreeFromArray({ ...prevState, array: arr, nextSeq });
      pushFrame(frames, {
        algorithmId,
        operation: isPQ ? TreeOperationType.ENQUEUE : TreeOperationType.INSERT,
        state,
        description: `Sift-up: swap index ${idx} with parent index ${parentIdx} = floor((${idx}-1)/2).`,
        codeLine: 5,
        stats,
        nodeStates: {
          [`tnode-${idx + 1}`]: TreeNodeVisualState.VISITED,
          [`tnode-${parentIdx + 1}`]: TreeNodeVisualState.CURRENT,
        },
        activeIndices: [idx, parentIdx],
      });
      idx = parentIdx;
    } else {
      break;
    }
  }

  pushFrame(frames, {
    algorithmId,
    operation: isPQ ? TreeOperationType.ENQUEUE : TreeOperationType.INSERT,
    state,
    description: `Heap property restored at index ${idx}.`,
    codeLine: 7,
    stats,
    nodeStates: { [`tnode-${idx + 1}`]: TreeNodeVisualState.COMPLETED },
    matchedIndices: [idx],
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: isPQ ? TreeOperationType.ENQUEUE : TreeOperationType.INSERT,
      value: val,
      message: `Inserted ${val} (${stats.swaps} swap(s)).`,
      stats,
    }),
  };
}

export function runHeapExtractRoot(prevState, algorithmId = 'min-heap') {
  const arr = prevState.array ? prevState.array.map((x) => (typeof x === 'object' ? { ...x } : x)) : [];
  const isMin = prevState.isMin ?? (algorithmId !== 'max-heap');
  const isPQ = prevState.isPQ ?? (algorithmId === 'priority-queue');
  const op = isPQ ? TreeOperationType.DEQUEUE : TreeOperationType.EXTRACT_ROOT;

  if (arr.length === 0) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: op,
        error: 'Cannot extract from an empty heap.',
      }),
    };
  }

  const frames = [];
  const stats = createEmptyTreeStats();
  const rootItem = arr[0];
  const extractedVal = typeof rootItem === 'object' ? rootItem.value : rootItem;

  pushFrame(frames, {
    algorithmId,
    operation: op,
    state: prevState,
    description: `Extracting root ${extractedVal} from index 0.`,
    codeLine: 2,
    stats,
    nodeStates: { 'tnode-1': TreeNodeVisualState.PENDING_DELETION },
    activeIndices: [0],
  });

  const last = arr.pop();
  stats.releases += 1;
  if (arr.length > 0) {
    arr[0] = last;
  }

  let state = syncHeapTreeFromArray({ ...prevState, array: arr });
  if (arr.length > 0) {
    pushFrame(frames, {
      algorithmId,
      operation: op,
      state,
      description: `Moved last element to index 0; sifting down.`,
      codeLine: 4,
      stats,
      nodeStates: { 'tnode-1': TreeNodeVisualState.CURRENT },
      activeIndices: [0],
    });

    let idx = 0;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let best = idx;
      if (left < arr.length) {
        stats.comparisons += 1;
        if (compareHeapItems(arr[left], arr[best], isMin)) best = left;
      }
      if (right < arr.length) {
        stats.comparisons += 1;
        if (compareHeapItems(arr[right], arr[best], isMin)) best = right;
      }
      if (best === idx) break;

      const tmp = arr[idx];
      arr[idx] = arr[best];
      arr[best] = tmp;
      stats.swaps += 1;
      state = syncHeapTreeFromArray({ ...prevState, array: arr });

      pushFrame(frames, {
        algorithmId,
        operation: op,
        state,
        description: `Sift-down: swap index ${idx} with child index ${best}.`,
        codeLine: 7,
        stats,
        nodeStates: {
          [`tnode-${idx + 1}`]: TreeNodeVisualState.VISITED,
          [`tnode-${best + 1}`]: TreeNodeVisualState.CURRENT,
        },
        activeIndices: [idx, best],
      });
      idx = best;
    }
  }

  pushFrame(frames, {
    algorithmId,
    operation: op,
    state,
    description: `Extracted ${extractedVal}; heap property restored.`,
    codeLine: 9,
    stats,
    output: [extractedVal],
  });

  return {
    frames: capFrames(frames),
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: op,
      value: extractedVal,
      output: [extractedVal],
      message: `Extracted ${extractedVal}.`,
      stats,
    }),
  };
}

export function runHeapPeek(state, algorithmId = 'min-heap') {
  const stats = createEmptyTreeStats();
  if (!state.array || state.array.length === 0) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.PEEK,
        error: 'Heap is empty.',
      }),
    };
  }
  const top = state.array[0];
  const val = typeof top === 'object' ? top.value : top;
  const frames = [
    buildTreeFrame({
      stepIndex: 0,
      algorithmId,
      operation: TreeOperationType.PEEK,
      state,
      description: `Peek root at index 0: ${val}.`,
      codeLine: 1,
      stats,
      nodeStates: { 'tnode-1': TreeNodeVisualState.MATCHED },
      matchedIndices: [0],
      output: [val],
    }),
  ];
  return {
    frames,
    nextState: state,
    result: createTreeOperationResult({
      ok: true,
      operation: TreeOperationType.PEEK,
      value: val,
      output: [val],
      message: `Peek: ${val}`,
      stats,
    }),
  };
}
