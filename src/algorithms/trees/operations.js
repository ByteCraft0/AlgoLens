/**
 * @file operations.js
 * Unified Phase 04 operation dispatcher for Trees & Hashing.
 */

import { TreeOperationType } from './contracts.js';
import { BINARY_TREE_PRESETS, buildBinaryTreeFromTokens } from './nodeModel.js';
import {
  runPreorderTraversal,
  runInorderTraversal,
  runPostorderTraversal,
  runLevelOrderTraversal,
  runBinaryTreeHeight,
  runBinaryTreeDiameter,
} from './binaryTreeOps.js';
import { runBstInsert, runBstDelete, runBstSearch, runBstValidate } from './bstOps.js';
import { runAvlInsert, runAvlDelete } from './avlOps.js';
import { runRedBlackInsert } from './redBlackOps.js';
import { buildInitialHeapState, runHeapInsert, runHeapExtractRoot, runHeapPeek } from './heapOps.js';
import { buildInitialTrieState, runTrieInsert, runTrieSearch, runTriePrefixMatch } from './trieOps.js';
import {
  buildInitialSegmentTreeState,
  runSegmentRangeQuery,
  runSegmentPointUpdate,
  buildInitialFenwickState,
  runFenwickPrefixQuery,
  runFenwickRangeQuery,
  runFenwickPointUpdate,
} from './rangeQueryOps.js';
import {
  buildInitialHashState,
  runHashInsert,
  runHashSearch,
  runHashDelete,
} from '../hashing/hashEngine.js';
import { buildTreeFrame } from './frameBuilder.js';

export function createInitialTreeOrHashState(algorithmId, options = {}) {
  if (algorithmId.startsWith('binary-tree-')) {
    const tokens = options.tokens ?? BINARY_TREE_PRESETS.default;
    return buildBinaryTreeFromTokens(tokens);
  }
  if (algorithmId.startsWith('bst-')) {
    let s = buildBinaryTreeFromTokens([]);
    s.kind = 'bst';
    for (const v of options.values ?? [50, 30, 70, 20, 40, 60, 80]) {
      s = runBstInsert(s, v, algorithmId).nextState;
    }
    return s;
  }
  if (algorithmId.startsWith('avl-')) {
    let s = buildBinaryTreeFromTokens([]);
    s.kind = 'avl';
    for (const v of options.values ?? [30, 20, 40, 10, 25, 50]) {
      s = runAvlInsert(s, v, algorithmId).nextState;
    }
    return s;
  }
  if (algorithmId === 'red-black-tree-insertion') {
    let s = buildBinaryTreeFromTokens([]);
    s.kind = 'red-black';
    for (const v of options.values ?? [40, 20, 60, 10, 30, 50, 70]) {
      s = runRedBlackInsert(s, v, algorithmId).nextState;
    }
    return s;
  }
  if (algorithmId === 'min-heap' || algorithmId === 'max-heap' || algorithmId === 'priority-queue') {
    return buildInitialHeapState(options.values ?? [45, 20, 35, 10, 25, 50], algorithmId);
  }
  if (algorithmId.startsWith('trie-')) {
    return buildInitialTrieState(options.words ?? ['algo', 'algorithm', 'all', 'tree', 'trie']);
  }
  if (algorithmId === 'segment-tree') {
    return buildInitialSegmentTreeState(options.values ?? [2, 5, 1, 4, 9, 3]);
  }
  if (algorithmId === 'fenwick-tree') {
    return buildInitialFenwickState(options.values ?? [3, 2, -1, 6, 5, 4, -3, 3]);
  }
  if (algorithmId.startsWith('hash-')) {
    return buildInitialHashState(algorithmId, options.capacity ?? 11, options.values ?? [22, 33, 15, 26, 4]);
  }
  return buildBinaryTreeFromTokens([]);
}

export function buildIdleTreeOrHashFrame(algorithmId, state, description = 'Ready.') {
  if (state?.kind === 'hashing') {
    return {
      stepIndex: 0,
      algorithmId,
      operation: TreeOperationType.INIT,
      description,
      codeLine: 1,
      stats: { comparisons: 0, nodeVisits: 0, collisions: 0, probes: 0 },
      snapshot: {
        kind: 'hashing',
        strategy: state.strategy,
        capacity: state.capacity,
        size: state.size,
        loadFactor: Number((state.size / state.capacity).toFixed(3)),
        buckets: state.buckets.map((c) => c.map((n) => ({ ...n }))),
        slots: state.slots.map((s) => ({ ...s })),
        logicalKeys: [...state.logicalKeys],
        activeBucket: null,
        probeSequence: [],
        collisionBuckets: [],
        matchedBucket: null,
        formula: '',
        key: null,
      },
    };
  }
  return buildTreeFrame({
    stepIndex: 0,
    algorithmId,
    operation: TreeOperationType.INIT,
    state,
    description,
    codeLine: 1,
  });
}

export function executeTreeOrHashOperation(algorithmId, state, operation, params = {}) {
  switch (operation) {
    case TreeOperationType.PREORDER:
      return runPreorderTraversal(state, algorithmId);
    case TreeOperationType.INORDER:
      return runInorderTraversal(state, algorithmId);
    case TreeOperationType.POSTORDER:
      return runPostorderTraversal(state, algorithmId);
    case TreeOperationType.LEVEL_ORDER:
      return runLevelOrderTraversal(state, algorithmId);
    case TreeOperationType.HEIGHT:
      return runBinaryTreeHeight(state, algorithmId);
    case TreeOperationType.DIAMETER:
      return runBinaryTreeDiameter(state, algorithmId);
    case TreeOperationType.INSERT:
    case TreeOperationType.ENQUEUE:
      if (state.kind === 'bst') return runBstInsert(state, params.value, algorithmId);
      if (state.kind === 'avl') return runAvlInsert(state, params.value, algorithmId);
      if (state.kind === 'red-black') return runRedBlackInsert(state, params.value, algorithmId);
      if (state.kind === 'min-heap' || state.kind === 'max-heap' || state.kind === 'priority-queue') {
        return runHeapInsert(state, params.value, params.priority, algorithmId);
      }
      return runBstInsert(state, params.value, algorithmId);
    case TreeOperationType.DELETE:
      if (state.kind === 'avl') return runAvlDelete(state, params.value, algorithmId);
      return runBstDelete(state, params.value, algorithmId);
    case TreeOperationType.SEARCH:
      return runBstSearch(state, params.value, algorithmId);
    case TreeOperationType.VALIDATE:
      return runBstValidate(state, algorithmId);
    case TreeOperationType.EXTRACT_ROOT:
    case TreeOperationType.DEQUEUE:
      return runHeapExtractRoot(state, algorithmId);
    case TreeOperationType.PEEK:
      return runHeapPeek(state, algorithmId);
    case TreeOperationType.TRIE_INSERT:
      return runTrieInsert(state, params.word, algorithmId);
    case TreeOperationType.TRIE_SEARCH:
      return runTrieSearch(state, params.word, algorithmId);
    case TreeOperationType.TRIE_PREFIX:
      return runTriePrefixMatch(state, params.word ?? '', algorithmId);
    case TreeOperationType.RANGE_QUERY:
      if (state.kind === 'fenwick-tree') return runFenwickRangeQuery(state, params.left, params.right, algorithmId);
      return runSegmentRangeQuery(state, params.left, params.right, algorithmId);
    case TreeOperationType.PREFIX_QUERY:
      return runFenwickPrefixQuery(state, params.index, algorithmId);
    case TreeOperationType.POINT_UPDATE:
      if (state.kind === 'fenwick-tree') return runFenwickPointUpdate(state, params.index, params.value, algorithmId);
      return runSegmentPointUpdate(state, params.index, params.value, algorithmId);
    case TreeOperationType.HASH_INSERT:
      return runHashInsert(state, params.key);
    case TreeOperationType.HASH_SEARCH:
      return runHashSearch(state, params.key);
    case TreeOperationType.HASH_DELETE:
      return runHashDelete(state, params.key);
    default:
      return { frames: [], nextState: state, result: { ok: false, error: `Unsupported operation: ${operation}` } };
  }
}
