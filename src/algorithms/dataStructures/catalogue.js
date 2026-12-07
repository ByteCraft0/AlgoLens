/**
 * @file catalogue.js
 * Complete Phase 03 Data Structure Catalogue (25 entries).
 */

import { DS_INDEX } from './dsIndex.js';
import { DSMode, DSOperationType } from './contracts.js';

const COMPLEXITY_BY_ID = {
  'singly-linked-list-traversal': {
    time: 'O(n)',
    space: 'O(1)',
    detail: 'Visits each of the n nodes once sequentially.',
  },
  'singly-linked-list-insert-beginning': {
    time: 'O(1)',
    space: 'O(1)',
    detail: 'Allocates node and updates head pointer in constant time.',
  },
  'singly-linked-list-insert-end': {
    time: 'O(1) with tail pointer / O(n) without tail',
    space: 'O(1)',
    detail: 'O(1) when tail is maintained; O(n) when traversing from head.',
  },
  'singly-linked-list-insert-position': {
    time: 'O(1) at head, O(n) at position k',
    space: 'O(1)',
    detail: 'Traverses k - 1 links to reach predecessor before relinking.',
  },
  'singly-linked-list-deletion': {
    time: 'O(1) at head, O(n) at position/value',
    space: 'O(1)',
    detail: 'Locates predecessor, relinks next, and releases removed node.',
  },
  'singly-linked-list-searching': {
    time: 'O(1) best, O(n) avg/worst',
    space: 'O(1)',
    detail: 'Linear scan comparing node values from head.',
  },
  'doubly-linked-list-insertion': {
    time: 'O(1) at ends, O(n) at position',
    space: 'O(1)',
    detail: 'Maintains both next and prev reciprocal links.',
  },
  'doubly-linked-list-deletion': {
    time: 'O(1) at ends, O(n) at position/value',
    space: 'O(1)',
    detail: 'Updates neighbor prev and next pointers directly.',
  },
  'doubly-linked-list-traversal': {
    time: 'O(n)',
    space: 'O(1)',
    detail: 'Follows next from head or prev from tail.',
  },
  'doubly-linked-list-reversal': {
    time: 'O(n)',
    space: 'O(1)',
    detail: 'Swaps next and prev for every node and exchanges head and tail.',
  },
  'circular-linked-list-insertion': {
    time: 'O(1) at ends (with tail), O(n) at position',
    space: 'O(1)',
    detail: 'Maintains tail.next -> head loop-back invariant.',
  },
  'circular-linked-list-deletion': {
    time: 'O(1) at head (with tail), O(n) at tail/position',
    space: 'O(1)',
    detail: 'Handles single-node self-loop and updates tail.next -> head.',
  },
  'circular-linked-list-traversal': {
    time: 'O(n)',
    space: 'O(1)',
    detail: 'Loops from head until curr returns to head.',
  },
  'array-stack': {
    time: 'O(1) push/pop/peek',
    space: 'O(capacity)',
    detail: 'Fixed-capacity contiguous buffer with top index.',
  },
  'linked-stack': {
    time: 'O(1) push/pop/peek',
    space: 'O(n)',
    detail: 'Dynamic node allocation at head; no fixed-capacity overflow.',
  },
  'balanced-parentheses': {
    time: 'O(n)',
    space: 'O(n) worst-case',
    detail: 'Single pass pushing opening brackets and matching closers.',
  },
  'postfix-evaluation': {
    time: 'O(n)',
    space: 'O(n) worst-case',
    detail: 'Single pass over tokens using an integer operand stack.',
  },
  'array-queue': {
    time: 'O(1) enqueue/dequeue/peek',
    space: 'O(capacity)',
    detail: 'Linear array queue; freed front slots cannot be reused without reset.',
  },
  'linked-queue': {
    time: 'O(1) enqueue/dequeue/peek',
    space: 'O(n)',
    detail: 'Dynamic linked nodes with maintained front and rear pointers.',
  },
  'circular-queue': {
    time: 'O(1) enqueue/dequeue/peek',
    space: 'O(capacity)',
    detail: 'Modular wrap-around reuses freed slots without shifting.',
  },
  'queue-using-stacks': {
    time: 'Amortized O(1), worst-case O(n) dequeue/peek',
    space: 'O(n)',
    detail: 'Each element is transferred from inStack to outStack at most once.',
  },
  'array-deque': {
    time: 'O(1) all endpoint operations',
    space: 'O(capacity)',
    detail: 'Circular array supporting wrap-around at both front and rear.',
  },
  'linked-deque': {
    time: 'O(1) all endpoint operations',
    space: 'O(n)',
    detail: 'Doubly linked nodes with head and tail pointers.',
  },
  'floyd-cycle-detection': {
    time: 'O(n)',
    space: 'O(1) auxiliary',
    detail: 'Slow moves 1 step, fast moves 2 steps; detects meeting by node identity.',
  },
  'singly-linked-list-reversal': {
    time: 'O(n)',
    space: 'O(1)',
    detail: 'Iterative 3-pointer reversal (prev, curr, next) in-place.',
  },
};

const OPERATIONS_BY_ID = {
  'singly-linked-list-traversal': [DSOperationType.TRAVERSE],
  'singly-linked-list-insert-beginning': [DSOperationType.INSERT_BEGINNING, DSOperationType.TRAVERSE],
  'singly-linked-list-insert-end': [DSOperationType.INSERT_END, DSOperationType.TRAVERSE],
  'singly-linked-list-insert-position': [DSOperationType.INSERT_POSITION, DSOperationType.INSERT_BEGINNING, DSOperationType.INSERT_END],
  'singly-linked-list-deletion': [DSOperationType.DELETE_BEGINNING, DSOperationType.DELETE_END, DSOperationType.DELETE_POSITION, DSOperationType.DELETE_VALUE],
  'singly-linked-list-searching': [DSOperationType.SEARCH, DSOperationType.TRAVERSE],
  'doubly-linked-list-insertion': [DSOperationType.INSERT_BEGINNING, DSOperationType.INSERT_END, DSOperationType.INSERT_POSITION],
  'doubly-linked-list-deletion': [DSOperationType.DELETE_BEGINNING, DSOperationType.DELETE_END, DSOperationType.DELETE_POSITION, DSOperationType.DELETE_VALUE],
  'doubly-linked-list-traversal': [DSOperationType.TRAVERSE_FORWARD, DSOperationType.TRAVERSE_BACKWARD],
  'doubly-linked-list-reversal': [DSOperationType.REVERSE, DSOperationType.TRAVERSE_FORWARD],
  'circular-linked-list-insertion': [DSOperationType.INSERT_BEGINNING, DSOperationType.INSERT_END, DSOperationType.INSERT_POSITION],
  'circular-linked-list-deletion': [DSOperationType.DELETE_BEGINNING, DSOperationType.DELETE_END, DSOperationType.DELETE_POSITION],
  'circular-linked-list-traversal': [DSOperationType.TRAVERSE],
  'array-stack': [DSOperationType.PUSH, DSOperationType.POP, DSOperationType.PEEK],
  'linked-stack': [DSOperationType.PUSH, DSOperationType.POP, DSOperationType.PEEK],
  'balanced-parentheses': [DSOperationType.VALIDATE_PARENS],
  'postfix-evaluation': [DSOperationType.EVALUATE_POSTFIX],
  'array-queue': [DSOperationType.ENQUEUE, DSOperationType.DEQUEUE, DSOperationType.PEEK],
  'linked-queue': [DSOperationType.ENQUEUE, DSOperationType.DEQUEUE, DSOperationType.PEEK],
  'circular-queue': [DSOperationType.ENQUEUE, DSOperationType.DEQUEUE, DSOperationType.PEEK],
  'queue-using-stacks': [DSOperationType.ENQUEUE, DSOperationType.DEQUEUE, DSOperationType.PEEK],
  'array-deque': [DSOperationType.INSERT_FRONT, DSOperationType.INSERT_REAR, DSOperationType.DELETE_FRONT, DSOperationType.DELETE_REAR, DSOperationType.PEEK_FRONT, DSOperationType.PEEK_REAR],
  'linked-deque': [DSOperationType.INSERT_FRONT, DSOperationType.INSERT_REAR, DSOperationType.DELETE_FRONT, DSOperationType.DELETE_REAR, DSOperationType.PEEK_FRONT, DSOperationType.PEEK_REAR],
  'floyd-cycle-detection': [DSOperationType.DETECT_CYCLE],
  'singly-linked-list-reversal': [DSOperationType.REVERSE, DSOperationType.TRAVERSE],
};

const COMPARISON_GROUP_BY_ID = {
  'array-stack': 'stack-storage',
  'linked-stack': 'stack-storage',
  'array-queue': 'queue-storage',
  'circular-queue': 'queue-storage',
  'linked-queue': 'queue-storage',
  'queue-using-stacks': 'queue-storage',
  'array-deque': 'deque-storage',
  'linked-deque': 'deque-storage',
  'singly-linked-list-insert-beginning': 'linked-endpoints',
  'singly-linked-list-insert-end': 'linked-endpoints',
  'doubly-linked-list-insertion': 'linked-endpoints',
  'singly-linked-list-deletion': 'linked-endpoints',
  'doubly-linked-list-deletion': 'linked-endpoints',
};

const PRESETS_BY_ID = {
  'balanced-parentheses': [
    { label: 'Balanced Nested', expression: '{[()()]}' },
    { label: 'Mismatched Closer', expression: '([)]' },
    { label: 'Premature Closer', expression: '())' },
    { label: 'Unclosed Opener', expression: '(({}' },
    { label: 'With Non-Brackets', expression: 'a + (b * [c - d])' },
  ],
  'postfix-evaluation': [
    { label: 'Standard RPN', expression: '5 1 2 + 4 * + 3 -' },
    { label: 'Negative & Division', expression: '-10 3 / 2 *' },
    { label: 'Order Matters (Sub/Div)', expression: '20 4 - 2 /' },
    { label: 'Division by Zero Error', expression: '8 0 /' },
  ],
  'floyd-cycle-detection': [
    { label: 'Cycle at Index 1', values: [10, 20, 30, 40, 50], cycleEntryIndex: 1 },
    { label: 'Cycle at Head (0)', values: [10, 20, 30, 40], cycleEntryIndex: 0 },
    { label: 'Self-Cycle Single Node', values: [42], cycleEntryIndex: 0 },
    { label: 'Acyclic List', values: [10, 20, 30, 40], cycleEntryIndex: -1 },
    { label: 'Duplicate Values w/ Cycle', values: [5, 5, 5, 5], cycleEntryIndex: 1 },
  ],
};

const DEFAULT_LIST_PRESETS = [
  { label: 'Standard (4 nodes)', values: [10, 20, 30, 40] },
  { label: 'Duplicates & Negatives', values: [5, -3, 5, 12] },
  { label: 'Single Node', values: [42] },
  { label: 'Empty', values: [] },
];

export const DS_CATALOGUE = Object.freeze(
  DS_INDEX.map((entry) => ({
    ...entry,
    complexity: COMPLEXITY_BY_ID[entry.id],
    supportedOperations: OPERATIONS_BY_ID[entry.id] || [],
    comparisonGroup: COMPARISON_GROUP_BY_ID[entry.id] || null,
    presets: PRESETS_BY_ID[entry.id] || DEFAULT_LIST_PRESETS,
    isArrayBacked: [
      DSMode.ARRAY_STACK,
      DSMode.LINEAR_QUEUE,
      DSMode.CIRCULAR_QUEUE,
      DSMode.ARRAY_DEQUE,
    ].includes(entry.mode),
    isExpressionMode: [
      DSMode.EXPRESSION_STACK,
      DSMode.POSTFIX_EVAL,
    ].includes(entry.mode),
  }))
);

export function getDataStructureById(id) {
  return DS_CATALOGUE.find((item) => item.id === id) || null;
}
