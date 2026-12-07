import { describe, expect, it } from 'vitest';
import {
  TREE_LIMITS,
  TreeOperationType,
  parseLevelOrderInput,
  parseIntegerArrayInput,
  validateTrieWord,
} from '../algorithms/trees/contracts.js';
import {
  BINARY_TREE_PRESETS,
  buildBinaryTreeFromString,
  buildBinaryTreeFromTokens,
  createTreeNode,
  formatSimAddress,
  generateSeededBinaryTreeTokens,
} from '../algorithms/trees/nodeModel.js';
import { computeTreeLayout } from '../algorithms/trees/layoutEngine.js';
import {
  validateBinaryTreeInvariants,
  validateBstInvariants,
  validateAvlInvariants,
  validateRedBlackInvariants,
  validateHeapInvariants,
} from '../algorithms/trees/invariants.js';
import {
  createInitialTreeOrHashState,
  executeTreeOrHashOperation,
} from '../algorithms/trees/operations.js';
import { buildInitialHashState, runHashDelete, runHashInsert, runHashSearch } from '../algorithms/hashing/hashEngine.js';

describe('Phase 04 Shared Tree & Hashing Engines', () => {
  it('validates level-order parser and rejects orphan nodes', () => {
    expect(parseLevelOrderInput('50, 30, 70, 20, 40, null, 80').ok).toBe(true);
    expect(parseLevelOrderInput('null, 10').ok).toBe(false);
    expect(parseLevelOrderInput('10, null, null, 99').ok).toBe(false);
    expect(parseLevelOrderInput('10, abc').ok).toBe(false);
  });

  it('runs all 6 binary tree operations accurately and preserves duplicate values via unique IDs', () => {
    const state = buildBinaryTreeFromTokens([10, 20, 20, 30, 40, null, 50]);
    expect(validateBinaryTreeInvariants(state).valid).toBe(true);

    const pre = executeTreeOrHashOperation('binary-tree-preorder', state, TreeOperationType.PREORDER);
    const ino = executeTreeOrHashOperation('binary-tree-inorder', state, TreeOperationType.INORDER);
    const post = executeTreeOrHashOperation('binary-tree-postorder', state, TreeOperationType.POSTORDER);
    const lvl = executeTreeOrHashOperation('binary-tree-level-order', state, TreeOperationType.LEVEL_ORDER);
    const h = executeTreeOrHashOperation('binary-tree-height', state, TreeOperationType.HEIGHT);
    const d = executeTreeOrHashOperation('binary-tree-diameter', state, TreeOperationType.DIAMETER);

    expect(pre.result.output).toEqual([10, 20, 30, 40, 20, 50]);
    expect(ino.result.output).toEqual([30, 20, 40, 10, 20, 50]);
    expect(post.result.output).toEqual([30, 40, 20, 50, 20, 10]);
    expect(lvl.result.output).toEqual([10, 20, 20, 30, 40, 50]);
    expect(h.result.value).toBe(2);
    expect(d.result.value).toBe(4);

    // Edge cases: empty & single node
    const empty = buildBinaryTreeFromTokens(BINARY_TREE_PRESETS.empty);
    expect(executeTreeOrHashOperation('binary-tree-height', empty, TreeOperationType.HEIGHT).result.value).toBe(-1);
    expect(executeTreeOrHashOperation('binary-tree-diameter', empty, TreeOperationType.DIAMETER).result.value).toBe(0);

    const single = buildBinaryTreeFromTokens(BINARY_TREE_PRESETS.single);
    expect(executeTreeOrHashOperation('binary-tree-height', single, TreeOperationType.HEIGHT).result.value).toBe(0);
    expect(executeTreeOrHashOperation('binary-tree-diameter', single, TreeOperationType.DIAMETER).result.value).toBe(0);
  });

  it('computes non-overlapping deterministic layouts for trees', () => {
    const state = buildBinaryTreeFromTokens(generateSeededBinaryTreeTokens(42, 11));
    const frame = executeTreeOrHashOperation('binary-tree-preorder', state, TreeOperationType.PREORDER).frames[0];
    const layout = computeTreeLayout(frame.snapshot);
    expect(Object.keys(layout.positions)).toHaveLength(11);
    const xs = Object.values(layout.positions).map((p) => p.x);
    expect(new Set(xs).size).toBe(11);
  });

  it('enforces BST insertion, deletion (leaf/1-child/2-child/root), search, and full-subtree validation', () => {
    let bst = createInitialTreeOrHashState('bst-insertion', { values: [50, 30, 70, 20, 40, 60, 80] });
    expect(validateBstInvariants(bst).valid).toBe(true);

    // Duplicate rejection
    const dup = executeTreeOrHashOperation('bst-insertion', bst, TreeOperationType.INSERT, { value: 40 });
    expect(dup.result.ok).toBe(false);

    // Search
    expect(executeTreeOrHashOperation('bst-searching', bst, TreeOperationType.SEARCH, { value: 60 }).result.found).toBe(true);
    expect(executeTreeOrHashOperation('bst-searching', bst, TreeOperationType.SEARCH, { value: 99 }).result.found).toBe(false);

    // Delete leaf (20), 1-child, 2-child root (50)
    bst = executeTreeOrHashOperation('bst-deletion', bst, TreeOperationType.DELETE, { value: 20 }).nextState;
    expect(validateBstInvariants(bst).valid).toBe(true);
    bst = executeTreeOrHashOperation('bst-deletion', bst, TreeOperationType.DELETE, { value: 50 }).nextState;
    expect(validateBstInvariants(bst).valid).toBe(true);
    expect(bst.nodes.get(bst.rootId).value).toBe(60);

    // Validation catches deep subtree violation (e.g., 55 in left subtree of 50)
    const badBst = buildBinaryTreeFromTokens([50, 30, 70, 20, 55]);
    expect(validateBstInvariants(badBst).valid).toBe(false);
    expect(executeTreeOrHashOperation('bst-validation', badBst, TreeOperationType.VALIDATE).result.found).toBe(false);

    // INT32 boundary values
    let boundaryBst = createInitialTreeOrHashState('bst-insertion', { values: [TREE_LIMITS.INT32_MIN, 0, TREE_LIMITS.INT32_MAX] });
    expect(validateBstInvariants(boundaryBst).valid).toBe(true);
  });

  it('maintains AVL invariants across LL, RR, LR, RL rotations and cascading deletions', () => {
    // LL: 30, 20, 10
    let ll = createInitialTreeOrHashState('avl-tree-insertion', { values: [30, 20, 10] });
    expect(validateAvlInvariants(ll).valid).toBe(true);
    expect(ll.nodes.get(ll.rootId).value).toBe(20);

    // RR: 10, 20, 30
    let rr = createInitialTreeOrHashState('avl-tree-insertion', { values: [10, 20, 30] });
    expect(validateAvlInvariants(rr).valid).toBe(true);
    expect(rr.nodes.get(rr.rootId).value).toBe(20);

    // LR: 30, 10, 20
    let lr = createInitialTreeOrHashState('avl-tree-insertion', { values: [30, 10, 20] });
    expect(validateAvlInvariants(lr).valid).toBe(true);
    expect(lr.nodes.get(lr.rootId).value).toBe(20);

    // RL: 10, 30, 20
    let rl = createInitialTreeOrHashState('avl-tree-insertion', { values: [10, 30, 20] });
    expect(validateAvlInvariants(rl).valid).toBe(true);
    expect(rl.nodes.get(rl.rootId).value).toBe(20);

    // Seeded insertions + deletions
    let avl = createInitialTreeOrHashState('avl-tree-insertion', { values: [] });
    const seq = [50, 25, 75, 10, 30, 60, 80, 5, 15, 27, 55, 1];
    for (const v of seq) {
      avl = executeTreeOrHashOperation('avl-tree-insertion', avl, TreeOperationType.INSERT, { value: v }).nextState;
      expect(validateAvlInvariants(avl).valid).toBe(true);
    }
    for (const v of [80, 75, 60, 55, 50]) {
      avl = executeTreeOrHashOperation('avl-tree-deletion', avl, TreeOperationType.DELETE, { value: v }).nextState;
      expect(validateAvlInvariants(avl).valid).toBe(true);
    }
  });

  it('maintains Red-Black Tree invariants across recolorings and rotations', () => {
    let rb = createInitialTreeOrHashState('red-black-tree-insertion', { values: [] });
    for (const v of [10, 20, 30, 15, 25, 5, 1, 50, 40, 60, 35, 45]) {
      rb = executeTreeOrHashOperation('red-black-tree-insertion', rb, TreeOperationType.INSERT, { value: v }).nextState;
      expect(validateRedBlackInvariants(rb).valid).toBe(true);
    }
  });

  it('maintains Min Heap, Max Heap, and Priority Queue with FIFO equal-priority tie-breaking', () => {
    let minH = createInitialTreeOrHashState('min-heap', { values: [15, -3, 7, -3, 20, 0] });
    expect(validateHeapInvariants(minH.array, true).valid).toBe(true);
    const extracted = [];
    while (minH.array.length > 0) {
      const res = executeTreeOrHashOperation('min-heap', minH, TreeOperationType.EXTRACT_ROOT);
      extracted.push(res.result.value);
      minH = res.nextState;
      expect(validateHeapInvariants(minH.array, true).valid).toBe(true);
    }
    expect(extracted).toEqual([-3, -3, 0, 7, 15, 20]);

    // Priority Queue equal-priority FIFO tie-breaking
    let pq = createInitialTreeOrHashState('priority-queue', { values: [] });
    pq = executeTreeOrHashOperation('priority-queue', pq, TreeOperationType.ENQUEUE, { value: 101, priority: 2 }).nextState;
    pq = executeTreeOrHashOperation('priority-queue', pq, TreeOperationType.ENQUEUE, { value: 102, priority: 1 }).nextState;
    pq = executeTreeOrHashOperation('priority-queue', pq, TreeOperationType.ENQUEUE, { value: 103, priority: 2 }).nextState;
    pq = executeTreeOrHashOperation('priority-queue', pq, TreeOperationType.ENQUEUE, { value: 104, priority: 2 }).nextState;

    const pqOrder = [];
    while (pq.array.length > 0) {
      const r = executeTreeOrHashOperation('priority-queue', pq, TreeOperationType.DEQUEUE);
      pqOrder.push(r.result.value);
      pq = r.nextState;
    }
    expect(pqOrder).toEqual([102, 101, 103, 104]);
  });

  it('supports Trie insertion, exact search, and deterministic prefix matching', () => {
    expect(validateTrieWord('Hello').ok).toBe(false);
    expect(validateTrieWord('', { allowEmpty: true }).ok).toBe(true);

    let trie = createInitialTreeOrHashState('trie-insertion', { words: ['cat', 'car', 'cart', 'dog'] });
    expect(executeTreeOrHashOperation('trie-searching', trie, TreeOperationType.TRIE_SEARCH, { word: 'ca' }).result.found).toBe(false);
    expect(executeTreeOrHashOperation('trie-searching', trie, TreeOperationType.TRIE_SEARCH, { word: 'car' }).result.found).toBe(true);

    const pref = executeTreeOrHashOperation('trie-prefix-matching', trie, TreeOperationType.TRIE_PREFIX, { word: 'ca' });
    expect(pref.result.output).toEqual(['car', 'cart', 'cat']);

    const all = executeTreeOrHashOperation('trie-prefix-matching', trie, TreeOperationType.TRIE_PREFIX, { word: '' });
    expect(all.result.output).toEqual(['car', 'cart', 'cat', 'dog']);
  });

  it('matches direct-sum oracle for Segment Tree and Fenwick Tree', () => {
    const arr = [2, 5, -1, 4, 9, 3];
    let seg = createInitialTreeOrHashState('segment-tree', { values: arr });
    let bit = createInitialTreeOrHashState('fenwick-tree', { values: arr });

    expect(executeTreeOrHashOperation('segment-tree', seg, TreeOperationType.RANGE_QUERY, { left: 1, right: 4 }).result.value).toBe(17);
    expect(executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.RANGE_QUERY, { left: 1, right: 4 }).result.value).toBe(17);

    seg = executeTreeOrHashOperation('segment-tree', seg, TreeOperationType.POINT_UPDATE, { index: 2, value: 10 }).nextState;
    bit = executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.POINT_UPDATE, { index: 2, value: 11 }).nextState;

    expect(executeTreeOrHashOperation('segment-tree', seg, TreeOperationType.RANGE_QUERY, { left: 0, right: 5 }).result.value).toBe(33);
    expect(executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.RANGE_QUERY, { left: 0, right: 5 }).result.value).toBe(33);
  });

  it('handles Separate Chaining, Linear Probing, Quadratic Probing, and Double Hashing with tombstones and negative keys', () => {
    for (const strat of ['hash-separate-chaining', 'hash-linear-probing', 'hash-quadratic-probing', 'hash-double-hashing']) {
      let ht = buildInitialHashState(strat, 7, [-5, 2, 9, 16]);
      expect(ht.size).toBe(4);
      expect(executeTreeOrHashOperation(strat, ht, TreeOperationType.HASH_SEARCH, { key: -5 }).result.found).toBe(true);
      expect(executeTreeOrHashOperation(strat, ht, TreeOperationType.HASH_INSERT, { key: 9 }).result.ok).toBe(false);

      // Delete middle collision element, verify subsequent probe still finds 16, then reuse tombstone
      ht = executeTreeOrHashOperation(strat, ht, TreeOperationType.HASH_DELETE, { key: 2 }).nextState;
      expect(executeTreeOrHashOperation(strat, ht, TreeOperationType.HASH_SEARCH, { key: 16 }).result.found).toBe(true);
      const ins23 = executeTreeOrHashOperation(strat, ht, TreeOperationType.HASH_INSERT, { key: 23 });
      expect(ins23.result.ok).toBe(true);
      ht = ins23.nextState;
      expect(executeTreeOrHashOperation(strat, ht, TreeOperationType.HASH_SEARCH, { key: 23 }).result.found).toBe(true);
    }
  });

  it('covers boundary conditions, error paths, RB triangle rotations, Trie layout, and invariant violations', () => {
    // Contracts & nodeModel boundaries
    expect(formatSimAddress(null)).toBe('NULL');
    expect(parseIntegerArrayInput(123).ok).toBe(false);
    expect(parseIntegerArrayInput('1, abc').ok).toBe(false);
    expect(parseIntegerArrayInput('9999999999999').ok).toBe(false);
    expect(parseIntegerArrayInput('1, 2, 3', 2).ok).toBe(false);
    expect(buildBinaryTreeFromString('10, 20, 30').ok).toBe(true);
    expect(buildBinaryTreeFromString('null, 20').ok).toBe(false);
    expect(validateTrieWord(123).ok).toBe(false);
    expect(validateTrieWord('').ok).toBe(false);
    expect(validateTrieWord('a'.repeat(25)).ok).toBe(false);

    // Layout engine: empty + Trie
    expect(computeTreeLayout(null).edges).toEqual([]);
    const trieState = createInitialTreeOrHashState('trie-insertion', { words: ['ab', 'ac', 'b'] });
    const trieFrame = executeTreeOrHashOperation('trie-prefix-matching', trieState, TreeOperationType.TRIE_PREFIX, { word: 'a' }).frames[0];
    const trieLayout = computeTreeLayout(trieFrame.snapshot);
    expect(Object.keys(trieLayout.positions).length).toBeGreaterThanOrEqual(4);

    // BST & AVL error/edge cases
    let emptyBst = createInitialTreeOrHashState('bst-insertion', { values: [] });
    expect(executeTreeOrHashOperation('bst-insertion', emptyBst, TreeOperationType.INSERT, { value: 'bad' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('bst-searching', emptyBst, TreeOperationType.SEARCH, { value: 'bad' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('bst-deletion', emptyBst, TreeOperationType.DELETE, { value: 10 }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('bst-deletion', emptyBst, TreeOperationType.DELETE, { value: 'bad' }).result.ok).toBe(false);
    let oneChildBst = createInitialTreeOrHashState('bst-insertion', { values: [50, 30, 20] });
    expect(executeTreeOrHashOperation('bst-deletion', oneChildBst, TreeOperationType.DELETE, { value: 30 }).result.ok).toBe(true);
    expect(executeTreeOrHashOperation('bst-deletion', oneChildBst, TreeOperationType.DELETE, { value: 999 }).result.ok).toBe(false);

    let avl = createInitialTreeOrHashState('avl-tree-insertion', { values: [] });
    expect(executeTreeOrHashOperation('avl-tree-insertion', avl, TreeOperationType.INSERT, { value: 'bad' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('avl-tree-deletion', avl, TreeOperationType.DELETE, { value: 'bad' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('avl-tree-deletion', avl, TreeOperationType.DELETE, { value: 42 }).result.ok).toBe(false);
    avl = createInitialTreeOrHashState('avl-tree-insertion', { values: [20, 10, 30] });
    expect(executeTreeOrHashOperation('avl-tree-insertion', avl, TreeOperationType.INSERT, { value: 20 }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('avl-tree-deletion', avl, TreeOperationType.DELETE, { value: 20 }).result.ok).toBe(true);

    // RB Case 2a (LR) & Case 2b (RL) + duplicate + invalid
    let rb = createInitialTreeOrHashState('red-black-tree-insertion', { values: [10, 30, 20, 5, 8] });
    expect(validateRedBlackInvariants(rb).valid).toBe(true);
    expect(executeTreeOrHashOperation('red-black-tree-insertion', rb, TreeOperationType.INSERT, { value: 20 }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('red-black-tree-insertion', rb, TreeOperationType.INSERT, { value: 'bad' }).result.ok).toBe(false);

    // Heap peek, empty extract, invalid input
    let emptyH = createInitialTreeOrHashState('min-heap', { values: [] });
    expect(executeTreeOrHashOperation('min-heap', emptyH, TreeOperationType.PEEK).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('min-heap', emptyH, TreeOperationType.EXTRACT_ROOT).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('min-heap', emptyH, TreeOperationType.INSERT, { value: 'bad' }).result.ok).toBe(false);
    let h1 = createInitialTreeOrHashState('max-heap', { values: [10, 20, 5] });
    expect(executeTreeOrHashOperation('max-heap', h1, TreeOperationType.PEEK).result.value).toBe(20);

    // Trie invalid & miss
    expect(executeTreeOrHashOperation('trie-insertion', trieState, TreeOperationType.TRIE_INSERT, { word: 'BAD!' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('trie-searching', trieState, TreeOperationType.TRIE_SEARCH, { word: 'BAD!' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('trie-searching', trieState, TreeOperationType.TRIE_SEARCH, { word: 'xyz' }).result.found).toBe(false);
    expect(executeTreeOrHashOperation('trie-prefix-matching', trieState, TreeOperationType.TRIE_PREFIX, { word: 'BAD!' }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('trie-prefix-matching', trieState, TreeOperationType.TRIE_PREFIX, { word: 'xyz' }).result.found).toBe(false);

    // Range-query invalid bounds & Fenwick prefix
    let seg = createInitialTreeOrHashState('segment-tree', { values: [1, 2, 3] });
    expect(executeTreeOrHashOperation('segment-tree', seg, TreeOperationType.RANGE_QUERY, { left: 2, right: 1 }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('segment-tree', seg, TreeOperationType.POINT_UPDATE, { index: 9, value: 5 }).result.ok).toBe(false);
    let bit = createInitialTreeOrHashState('fenwick-tree', { values: [1, 2, 3] });
    expect(executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.PREFIX_QUERY, { index: 2 }).result.value).toBe(6);
    expect(executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.PREFIX_QUERY, { index: -1 }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.RANGE_QUERY, { left: 2, right: 1 }).result.ok).toBe(false);
    expect(executeTreeOrHashOperation('fenwick-tree', bit, TreeOperationType.POINT_UPDATE, { index: 9, value: 1 }).result.ok).toBe(false);

    // Hashing invalid keys, full table, quadratic probe exhaustion, missing delete
    let hq = buildInitialHashState('hash-quadratic-probing', 7, [0, 7, 14, 21]);
    expect(runHashInsert(hq, 28).result.ok).toBe(false);
    expect(runHashInsert(hq, 'bad').result.ok).toBe(false);
    expect(runHashSearch(hq, 'bad').result.ok).toBe(false);
    expect(runHashDelete(hq, 'bad').result.ok).toBe(false);
    expect(runHashDelete(hq, 999).result.ok).toBe(false);
    let hsc = buildInitialHashState('hash-separate-chaining', 5, [1]);
    expect(runHashDelete(hsc, 999).result.ok).toBe(false);
    expect(runHashSearch(hsc, 999).result.found).toBe(false);

    // Invariant violation checks
    expect(validateBinaryTreeInvariants(null).valid).toBe(false);
    const badRoot = buildBinaryTreeFromTokens([10]);
    badRoot.rootId = null;
    expect(validateBinaryTreeInvariants(badRoot).valid).toBe(false);
    const cycleTree = buildBinaryTreeFromTokens([1, 2]);
    cycleTree.nodes.get('tnode-2').leftId = 'tnode-1';
    expect(validateBinaryTreeInvariants(cycleTree).valid).toBe(false);
    const orphanTree = buildBinaryTreeFromTokens([1]);
    orphanTree.nodes.set('tnode-99', createTreeNode(99, 99));
    expect(validateBinaryTreeInvariants(orphanTree).valid).toBe(false);
    expect(validateHeapInvariants([10, 5], true).valid).toBe(false);
    expect(validateHeapInvariants([5, 10], false).valid).toBe(false);
  });
});
