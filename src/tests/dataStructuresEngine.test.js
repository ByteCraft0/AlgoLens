import { describe, it, expect } from 'vitest';
import { DS_CATALOGUE, getDataStructureById } from '../algorithms/dataStructures/catalogue.js';
import { DS_INDEX } from '../algorithms/dataStructures/dsIndex.js';
import { DSOperationType, DSMode, parseIntegerList } from '../algorithms/dataStructures/contracts.js';
import {
  createInitialStructureState,
  executeStructureOperation,
  runOperationSequence,
  buildIdleFrame,
} from '../algorithms/dataStructures/operations.js';
import {
  validateStateInvariants,
  validateSinglyLinkedInvariants,
  validateDoublyLinkedInvariants,
  validateCircularLinkedInvariants,
  validateArrayStackInvariants,
  validateLinearQueueInvariants,
  validateCircularBufferInvariants,
} from '../algorithms/dataStructures/invariants.js';
import { createNodeRecord } from '../algorithms/dataStructures/nodeModel.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function linkedValues(state) {
  const out = [];
  let curr = state.headId;
  const seen = new Set();
  while (curr && !seen.has(curr)) {
    seen.add(curr);
    const node = state.nodes.get(curr);
    out.push(node.value);
    curr = node.nextId;
  }
  return out;
}

describe('Phase 03 Data Structure Catalogue & Contracts', () => {
  it('contains exactly 25 unique curriculum entries', () => {
    expect(DS_INDEX).toHaveLength(25);
    expect(DS_CATALOGUE).toHaveLength(25);
    const ids = new Set(DS_CATALOGUE.map((e) => e.id));
    expect(ids.size).toBe(25);
  });

  it('validates integer lists and rejects invalid values', () => {
    expect(parseIntegerList('10, -5, 10')).toEqual({ ok: true, values: [10, -5, 10] });
    expect(parseIntegerList('')).toEqual({ ok: true, values: [] });
    expect(parseIntegerList('10, abc').ok).toBe(false);
    expect(parseIntegerList('999999999999999').ok).toBe(false);
  });
});

describe('Linked List Operations & Invariants vs Reference Model', () => {
  it('handles singly linked list insert, delete, search, traverse, and invalid positions', () => {
    const seq = [
      { type: DSOperationType.INSERT_BEGINNING, value: 10 },
      { type: DSOperationType.INSERT_END, value: 30 },
      { type: DSOperationType.INSERT_POSITION, value: 20, position: 1 },
      { type: DSOperationType.INSERT_POSITION, value: 99, position: 10 }, // invalid
      { type: DSOperationType.SEARCH, value: 20 },
      { type: DSOperationType.SEARCH, value: 999 },
      { type: DSOperationType.DELETE_POSITION, position: 1 },
      { type: DSOperationType.DELETE_VALUE, value: 30 },
      { type: DSOperationType.DELETE_POSITION, position: 5 }, // invalid
      { type: DSOperationType.TRAVERSE },
    ];
    const { finalState, results } = runOperationSequence('singly-linked-list-insert-position', seq, { values: [] });
    expect(results[3].ok).toBe(false);
    expect(results[4]).toMatchObject({ ok: true, found: true, position: 1 });
    expect(results[5]).toMatchObject({ ok: true, found: false, position: -1 });
    expect(results[8].ok).toBe(false);
    expect(results[9]).toMatchObject({ ok: true, traversed: [10] });
    expect(linkedValues(finalState)).toEqual([10]);
    expect(validateStateInvariants(DSMode.SINGLY, { linkedState: finalState }).valid).toBe(true);
  });

  it('matches reference array on seeded randomized doubly linked list mutations', () => {
    const rng = mulberry32(202603);
    let state = createInitialStructureState('doubly-linked-list-insertion', { values: [1, 2] });
    const ref = [1, 2];

    for (let step = 0; step < 50; step += 1) {
      const opPick = Math.floor(rng() * 5);
      const val = Math.floor(rng() * 20) - 10;
      if (opPick === 0) {
        const res = executeStructureOperation('doubly-linked-list-insertion', state, DSOperationType.INSERT_BEGINNING, { value: val });
        state = res.nextState;
        ref.unshift(val);
      } else if (opPick === 1) {
        const res = executeStructureOperation('doubly-linked-list-insertion', state, DSOperationType.INSERT_END, { value: val });
        state = res.nextState;
        ref.push(val);
      } else if (opPick === 2 && ref.length > 0) {
        const pos = Math.floor(rng() * ref.length);
        const res = executeStructureOperation('doubly-linked-list-deletion', state, DSOperationType.DELETE_POSITION, { position: pos });
        state = res.nextState;
        ref.splice(pos, 1);
      } else if (opPick === 3) {
        const res = executeStructureOperation('doubly-linked-list-reversal', state, DSOperationType.REVERSE);
        state = res.nextState;
        ref.reverse();
      } else {
        const res = executeStructureOperation('doubly-linked-list-traversal', state, DSOperationType.TRAVERSE_BACKWARD);
        expect(res.result.traversed).toEqual([...ref].reverse());
      }
      expect(linkedValues(state)).toEqual(ref);
      expect(validateStateInvariants(DSMode.DOUBLY, { linkedState: state }).valid).toBe(true);
    }
  });

  it('maintains circular invariants including single-node self-loop and deletion', () => {
    const seq = [
      { type: DSOperationType.INSERT_BEGINNING, value: 10 },
      { type: DSOperationType.TRAVERSE },
      { type: DSOperationType.INSERT_END, value: 20 },
      { type: DSOperationType.INSERT_POSITION, value: 15, position: 1 },
      { type: DSOperationType.TRAVERSE },
      { type: DSOperationType.DELETE_BEGINNING },
      { type: DSOperationType.DELETE_END },
      { type: DSOperationType.DELETE_BEGINNING },
      { type: DSOperationType.DELETE_BEGINNING }, // underflow
    ];
    const { finalState, results } = runOperationSequence('circular-linked-list-insertion', seq, { values: [] });
    expect(results[1].traversed).toEqual([10]);
    expect(results[4].traversed).toEqual([10, 15, 20]);
    expect(results[8].ok).toBe(false);
    expect(finalState.size).toBe(0);
    expect(validateStateInvariants(DSMode.CIRCULAR, { linkedState: finalState }).valid).toBe(true);
  });

  it('detects cycles by node identity in Floyd cycle detection (even with duplicate values)', () => {
    const cyclic = createInitialStructureState('floyd-cycle-detection', { values: [5, 5, 5, 5], cycleEntryIndex: 1 });
    const res1 = executeStructureOperation('floyd-cycle-detection', cyclic, DSOperationType.DETECT_CYCLE);
    expect(res1.result).toMatchObject({ ok: true, hasCycle: true, cycleEntry: 1, cycleLength: 3 });

    const selfCycle = createInitialStructureState('floyd-cycle-detection', { values: [42], cycleEntryIndex: 0 });
    const res2 = executeStructureOperation('floyd-cycle-detection', selfCycle, DSOperationType.DETECT_CYCLE);
    expect(res2.result).toMatchObject({ ok: true, hasCycle: true, cycleEntry: 0, cycleLength: 1 });

    const acyclic = createInitialStructureState('floyd-cycle-detection', { values: [5, 5, 5], cycleEntryIndex: -1 });
    const res3 = executeStructureOperation('floyd-cycle-detection', acyclic, DSOperationType.DETECT_CYCLE);
    expect(res3.result).toMatchObject({ ok: true, hasCycle: false, cycleEntry: -1, cycleLength: 0 });
  });

  it('reverses singly linked list iteratively', () => {
    const { finalState } = runOperationSequence('singly-linked-list-reversal', [{ type: DSOperationType.REVERSE }], {
      values: [1, 2, 3, 4],
    });
    expect(linkedValues(finalState)).toEqual([4, 3, 2, 1]);
    expect(validateStateInvariants(DSMode.SINGLY, { linkedState: finalState }).valid).toBe(true);
  });
});

describe('Stacks, Queues, Deques & Expressions', () => {
  it('enforces array stack overflow/underflow and linked stack dynamic growth', () => {
    const arrRes = runOperationSequence(
      'array-stack',
      [
        { type: DSOperationType.PUSH, value: 10 },
        { type: DSOperationType.PUSH, value: 20 },
        { type: DSOperationType.PUSH, value: 30 }, // overflow at cap=2
        { type: DSOperationType.PEEK },
        { type: DSOperationType.POP },
        { type: DSOperationType.POP },
        { type: DSOperationType.POP }, // underflow
      ],
      { values: [], capacity: 2 }
    );
    expect(arrRes.results[2].ok).toBe(false);
    expect(arrRes.results[3].value).toBe(20);
    expect(arrRes.results[4].value).toBe(20);
    expect(arrRes.results[6].ok).toBe(false);

    const lnkRes = runOperationSequence(
      'linked-stack',
      [
        { type: DSOperationType.PUSH, value: 7 },
        { type: DSOperationType.PUSH, value: 8 },
        { type: DSOperationType.POP },
        { type: DSOperationType.PEEK },
      ],
      { values: [] }
    );
    expect(lnkRes.results[2].value).toBe(8);
    expect(lnkRes.results[3].value).toBe(7);
  });

  it('validates balanced parentheses and rejects mismatches', () => {
    const run = (expression) =>
      runOperationSequence('balanced-parentheses', [{ type: DSOperationType.VALIDATE_PARENS, expression }]).results[0];
    expect(run('{[()()]}').valid).toBe(true);
    expect(run('').valid).toBe(true);
    expect(run('a + (b * [c])').valid).toBe(true);
    expect(run('([)]').valid).toBe(false);
    expect(run('())').valid).toBe(false);
    expect(run('(({}').valid).toBe(false);
  });

  it('evaluates postfix expressions safely with truncation toward zero and rejects errors', () => {
    const evalRpn = (expression) =>
      runOperationSequence('postfix-evaluation', [{ type: DSOperationType.EVALUATE_POSTFIX, expression }]).results[0];
    expect(evalRpn('5 1 2 + 4 * + 3 -')).toMatchObject({ ok: true, result: 14 });
    expect(evalRpn('-10 3 /')).toMatchObject({ ok: true, result: -3 });
    expect(evalRpn('20 4 - 2 /')).toMatchObject({ ok: true, result: 8 });
    expect(evalRpn('8 0 /').ok).toBe(false);
    expect(evalRpn('5 +').ok).toBe(false);
    expect(evalRpn('5 6').ok).toBe(false);
    expect(evalRpn('5 abc +').ok).toBe(false);
    expect(evalRpn('2147483647 1 +').ok).toBe(false);
  });

  it('verifies linear queue, circular queue wrap-around, linked queue, and two-stack queue', () => {
    const lin = runOperationSequence(
      'array-queue',
      [
        { type: DSOperationType.ENQUEUE, value: 1 },
        { type: DSOperationType.ENQUEUE, value: 2 },
        { type: DSOperationType.DEQUEUE },
        { type: DSOperationType.ENQUEUE, value: 3 }, // linear queue rear=1 at cap=2 -> overflow!
      ],
      { values: [], capacity: 2 }
    );
    expect(lin.results[3].ok).toBe(false);

    const circ = runOperationSequence(
      'circular-queue',
      [
        { type: DSOperationType.ENQUEUE, value: 1 },
        { type: DSOperationType.ENQUEUE, value: 2 },
        { type: DSOperationType.DEQUEUE },
        { type: DSOperationType.ENQUEUE, value: 3 }, // wraps around!
        { type: DSOperationType.DEQUEUE },
        { type: DSOperationType.DEQUEUE },
      ],
      { values: [], capacity: 2 }
    );
    expect(circ.results[3].ok).toBe(true);
    expect(circ.results[4].value).toBe(2);
    expect(circ.results[5].value).toBe(3);

    const twoStack = runOperationSequence(
      'queue-using-stacks',
      [
        { type: DSOperationType.ENQUEUE, value: 10 },
        { type: DSOperationType.ENQUEUE, value: 20 },
        { type: DSOperationType.DEQUEUE },
        { type: DSOperationType.ENQUEUE, value: 30 },
        { type: DSOperationType.DEQUEUE },
        { type: DSOperationType.DEQUEUE },
      ],
      { values: [] }
    );
    expect(twoStack.results[2].value).toBe(10);
    expect(twoStack.results[4].value).toBe(20);
    expect(twoStack.results[5].value).toBe(30);
    expect(twoStack.totalStats.transfers).toBe(3);
  });

  it('verifies array deque and linked deque endpoint parity and capacity-1 edge case', () => {
    const ops = [
      { type: DSOperationType.INSERT_FRONT, value: 10 },
      { type: DSOperationType.INSERT_REAR, value: 20 },
      { type: DSOperationType.INSERT_FRONT, value: 5 },
      { type: DSOperationType.PEEK_FRONT },
      { type: DSOperationType.PEEK_REAR },
      { type: DSOperationType.DELETE_REAR },
      { type: DSOperationType.DELETE_FRONT },
      { type: DSOperationType.DELETE_FRONT },
    ];
    const arr = runOperationSequence('array-deque', ops, { values: [], capacity: 4 });
    const lnk = runOperationSequence('linked-deque', ops, { values: [] });
    expect(arr.results.map((r) => r.value)).toEqual(lnk.results.map((r) => r.value));
    expect(arr.results[3].value).toBe(5);
    expect(arr.results[4].value).toBe(20);

    const cap1 = runOperationSequence(
      'array-deque',
      [
        { type: DSOperationType.INSERT_FRONT, value: 99 },
        { type: DSOperationType.INSERT_REAR, value: 100 }, // full
        { type: DSOperationType.DELETE_REAR },
      ],
      { values: [], capacity: 1 }
    );
    expect(cap1.results[1].ok).toBe(false);
    expect(cap1.results[2].value).toBe(99);
  });

  it('generates valid idle frames for all 25 entries', () => {
    for (const entry of DS_CATALOGUE) {
      const state = createInitialStructureState(entry.id, { values: [1, 2, 3], capacity: 6 });
      const idle = buildIdleFrame(entry.id, state);
      expect(idle.snapshot.mode).toBe(entry.mode);
      expect(getDataStructureById(entry.id)).not.toBeNull();
    }
  });
});

describe('Task 2 — Structural Invariant Validators & Malformed State Detection', () => {
  it('validates singly linked invariants and detects null/cycle/dangling/size/tail violations', () => {
    expect(validateSinglyLinkedInvariants(null).valid).toBe(false);
    expect(validateSinglyLinkedInvariants({ nodes: new Map(), headId: 'n1', tailId: null, size: 0 }).valid).toBe(false);
    expect(validateSinglyLinkedInvariants({ nodes: new Map(), headId: null, tailId: 'n1', size: 0 }).valid).toBe(false);
    expect(validateSinglyLinkedInvariants({ nodes: new Map(), headId: null, tailId: null, size: 1 }).valid).toBe(false);

    const n1 = createNodeRecord(1, 10, 'node-2', null);
    const n2 = createNodeRecord(2, 20, 'node-1', null); // unintended cycle
    const cycMap = new Map([[n1.id, n1], [n2.id, n2]]);
    expect(validateSinglyLinkedInvariants({ nodes: cycMap, headId: n1.id, tailId: n2.id, size: 2 }).valid).toBe(false);

    const dangling = new Map([[n1.id, createNodeRecord(1, 10, 'missing', null)]]);
    expect(validateSinglyLinkedInvariants({ nodes: dangling, headId: n1.id, tailId: n1.id, size: 1 }).valid).toBe(false);

    const mismatch = new Map([[n1.id, createNodeRecord(1, 10, null, null)]]);
    expect(validateSinglyLinkedInvariants({ nodes: mismatch, headId: n1.id, tailId: 'other', size: 2 }).valid).toBe(false);
  });

  it('validates doubly linked invariants and detects broken prev/next links', () => {
    const n1 = createNodeRecord(1, 10, 'node-2', 'bad-prev');
    const n2 = createNodeRecord(2, 20, 'bad-tail-next', 'wrong-prev');
    const map = new Map([[n1.id, n1], [n2.id, n2]]);
    const res = validateDoublyLinkedInvariants({ nodes: map, headId: n1.id, tailId: n2.id, size: 2 });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('validates circular linked invariants and detects broken loop-back and size mismatch', () => {
    expect(validateCircularLinkedInvariants(null).valid).toBe(false);
    expect(validateCircularLinkedInvariants({ nodes: new Map(), headId: 'n1', tailId: null, size: 0 }).valid).toBe(false);
    expect(validateCircularLinkedInvariants({ nodes: new Map(), headId: null, tailId: 'n1', size: 0 }).valid).toBe(false);
    expect(validateCircularLinkedInvariants({ nodes: new Map(), headId: null, tailId: null, size: 1 }).valid).toBe(false);

    const n1 = createNodeRecord(1, 10, null, null);
    const map = new Map([[n1.id, n1]]);
    expect(validateCircularLinkedInvariants({ nodes: map, headId: n1.id, tailId: null, size: 1 }).valid).toBe(false);
    expect(validateCircularLinkedInvariants({ nodes: map, headId: n1.id, tailId: n1.id, size: 1 }).valid).toBe(false);

    n1.nextId = n1.id;
    expect(validateCircularLinkedInvariants({ nodes: map, headId: n1.id, tailId: n1.id, size: 1 }).valid).toBe(true);
    expect(validateCircularLinkedInvariants({ nodes: map, headId: n1.id, tailId: n1.id, size: 2 }).valid).toBe(false);
  });

  it('validates array stack, linear queue, and circular buffer invariants', () => {
    expect(validateArrayStackInvariants(null).valid).toBe(false);
    expect(validateArrayStackInvariants({ capacity: 2, size: 3, topIndex: 2 }).valid).toBe(false);
    expect(validateArrayStackInvariants({ capacity: 2, size: 1, topIndex: 1 }).valid).toBe(false);

    expect(validateLinearQueueInvariants(null).valid).toBe(false);
    expect(validateLinearQueueInvariants({ capacity: 3, size: 0, frontIndex: 0, rearIndex: -1 }).valid).toBe(false);
    expect(validateLinearQueueInvariants({ capacity: 3, size: 2, frontIndex: 2, rearIndex: 1 }).valid).toBe(false);
    expect(validateLinearQueueInvariants({ capacity: 3, size: 1, frontIndex: 0, rearIndex: 1 }).valid).toBe(false);

    expect(validateCircularBufferInvariants(null).valid).toBe(false);
    expect(validateCircularBufferInvariants({ capacity: 3, size: 4, frontIndex: 0, rearIndex: 0 }).valid).toBe(false);
    expect(validateCircularBufferInvariants({ capacity: 3, size: 0, frontIndex: 0, rearIndex: -1 }).valid).toBe(false);
    expect(validateCircularBufferInvariants({ capacity: 3, size: 2, frontIndex: 0, rearIndex: 2 }).valid).toBe(false);

    expect(validateStateInvariants('unknown-mode', {}).valid).toBe(true);
  });
});

describe('Phase 03 Edge Cases & Error Paths', () => {
  it('covers empty-state, invalid-type, and unsupported operation error paths', () => {
    const emptySll = createInitialStructureState('singly-linked-list-traversal', { values: [] });
    expect(executeStructureOperation('singly-linked-list-traversal', emptySll, DSOperationType.TRAVERSE).result.traversed).toEqual([]);
    expect(executeStructureOperation('singly-linked-list-traversal', emptySll, DSOperationType.TRAVERSE_BACKWARD).result.ok).toBe(false);
    expect(executeStructureOperation('singly-linked-list-deletion', emptySll, DSOperationType.DELETE_BEGINNING).result.ok).toBe(false);
    expect(executeStructureOperation('singly-linked-list-reversal', emptySll, DSOperationType.REVERSE).result.ok).toBe(true);
    expect(executeStructureOperation('floyd-cycle-detection', emptySll, DSOperationType.DETECT_CYCLE).result.hasCycle).toBe(false);
    expect(executeStructureOperation('singly-linked-list-insert-beginning', emptySll, 'unknown-op').result.ok).toBe(false);

    const emptyDll = createInitialStructureState('doubly-linked-list-traversal', { values: [] });
    expect(executeStructureOperation('doubly-linked-list-traversal', emptyDll, DSOperationType.TRAVERSE_BACKWARD).result.traversed).toEqual([]);
    expect(executeStructureOperation('singly-linked-list-deletion', createInitialStructureState('singly-linked-list-deletion', { values: [1, 2] }), DSOperationType.DELETE_VALUE, { value: 999 }).result.ok).toBe(false);

    // Stacks, Queues, Deques empty peeks & unsupported ops
    for (const [id, peekOp] of [
      ['array-stack', DSOperationType.PEEK],
      ['linked-stack', DSOperationType.PEEK],
      ['array-queue', DSOperationType.PEEK],
      ['linked-queue', DSOperationType.PEEK],
      ['circular-queue', DSOperationType.PEEK],
      ['queue-using-stacks', DSOperationType.PEEK],
      ['array-deque', DSOperationType.PEEK_FRONT],
      ['linked-deque', DSOperationType.PEEK_FRONT],
    ]) {
      const st = createInitialStructureState(id, { values: [], capacity: 2 });
      expect(executeStructureOperation(id, st, peekOp).result.ok).toBe(false);
      expect(executeStructureOperation(id, st, 'bad-op').result.ok).toBe(false);
    }

    // Balanced parentheses >100 chars & Postfix empty / >50 tokens
    expect(executeStructureOperation('balanced-parentheses', {}, DSOperationType.VALIDATE_PARENS, { expression: '('.repeat(101) }).result.ok).toBe(false);
    expect(executeStructureOperation('postfix-evaluation', {}, DSOperationType.EVALUATE_POSTFIX, { expression: '   ' }).result.ok).toBe(false);
    expect(executeStructureOperation('postfix-evaluation', {}, DSOperationType.EVALUATE_POSTFIX, { expression: Array(51).fill('1').join(' ') }).result.ok).toBe(false);
  });
});
