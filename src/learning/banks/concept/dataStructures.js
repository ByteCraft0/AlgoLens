/**
 * @file dataStructures.js
 * Concept quiz bank for Data Structures / Linked Structures (25 algorithms × 3 = 75 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function dsSpec(id, name, { time, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the structural invariant of ${name}.`,
      q: `Which statement accurately describes ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It always requires sorting all nodes on every insertion.' },
        { id: 'c', label: 'It provides O(1) random indexing by arbitrary integer offset on linked nodes.' },
        { id: 'd', label: 'It uses Floyd-Warshall relaxation to link nodes.' },
      ],
      correct: 'a',
      hints: [
        `Recall how ${name} updates pointers or indices.`,
        'Linked structures trade random access for O(1) local pointer updates.',
        'Rule out sorting or matrix-based distractors.',
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Analyze time and auxiliary space complexity of ${name}.`,
      q: `What are the typical time and auxiliary space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Auxiliary space ${space}` },
        { id: 'b', label: 'Time O(2ⁿ), Auxiliary space O(n²)' },
        { id: 'c', label: 'Time O(n!), Auxiliary space O(n³)' },
      ],
      correct: 'a',
      hints: [
        'Check whether traversal is needed or direct pointer/index access applies.',
        'Consider auxiliary space beyond the stored elements.',
        'Compare against exponential/factorial distractors.',
        `Time ${time}, Auxiliary space ${space}.`,
      ],
      exp: `${name}: ${time} time, ${space} auxiliary space.`,
    },
    misconceptionQ: {
      obj: `Verify edge cases and invariants for ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        'Consider empty structure, single-node, and head/tail boundary cases.',
        'Check pointer aliasing and LIFO/FIFO ordering rules.',
        'Verify whether the statement holds universally.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  dsSpec('singly-linked-list-traversal', 'Singly Linked List Traversal', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Follows each node’s next pointer sequentially from head until reaching NULL.',
    misconception: 'True or False: A Singly Linked List supports O(1) random access to the k-th element by index.',
    correctBool: false,
  }),
  dsSpec('singly-linked-list-insert-beginning', 'Singly Linked List Insertion at Beginning', {
    time: 'O(1)', space: 'O(1)',
    keyIdea: 'Links newNode->next = head and updates head = newNode in constant time.',
    misconception: 'True or False: Inserting at the head of a singly linked list requires traversing the list.',
    correctBool: false,
  }),
  dsSpec('singly-linked-list-insert-end', 'Singly Linked List Insertion at End', {
    time: 'O(n) without tail (O(1) with tail)', space: 'O(1)',
    keyIdea: 'Appends a new node after the last node, requiring O(n) traversal unless a tail pointer is maintained.',
    misconception: 'True or False: Maintaining a tail pointer makes end insertion O(1) in a singly linked list.',
    correctBool: true,
  }),
  dsSpec('singly-linked-list-insert-position', 'Singly Linked List Insertion at Position', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Advances to node at position - 1, links newNode->next = prev->next, then sets prev->next = newNode.',
    misconception: 'True or False: Inserting at position 0 is a special case that updates the head pointer.',
    correctBool: true,
  }),
  dsSpec('singly-linked-list-deletion', 'Singly Linked List Deletion', {
    time: 'O(n) by value/pos', space: 'O(1)',
    keyIdea: 'Relinks predecessor->next = target->next (or updates head if deleting index 0) and frees the removed node.',
    misconception: 'True or False: Deleting the tail node in a singly linked list is O(1) even with a tail pointer but no prev pointers.',
    correctBool: false,
  }),
  dsSpec('singly-linked-list-searching', 'Singly Linked List Searching', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Scans nodes linearly from head comparing values because non-contiguous nodes cannot be binary-searched in O(log n).',
    misconception: 'True or False: Binary search runs in O(log n) on a sorted singly linked list.',
    correctBool: false,
  }),
  dsSpec('doubly-linked-list-insertion', 'Doubly Linked List Insertion', {
    time: 'O(1) at known node / O(n) by pos', space: 'O(1)',
    keyIdea: 'Updates both prev and next pointers of the new node and its neighboring nodes consistently.',
    misconception: 'True or False: A doubly linked list node stores both a next pointer and a prev pointer.',
    correctBool: true,
  }),
  dsSpec('doubly-linked-list-deletion', 'Doubly Linked List Deletion', {
    time: 'O(1) given node pointer', space: 'O(1)',
    keyIdea: 'Directly unlinks a node given only its pointer by connecting node->prev->next and node->next->prev.',
    misconception: 'True or False: Given a direct pointer to an interior node, deleting it from a doubly linked list takes O(1) time.',
    correctBool: true,
  }),
  dsSpec('doubly-linked-list-traversal', 'Doubly Linked List Traversal', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Supports bidirectional traversal: forward via next from head and backward via prev from tail.',
    misconception: 'True or False: Doubly linked lists can be traversed backward from tail without recursion or extra stack memory.',
    correctBool: true,
  }),
  dsSpec('doubly-linked-list-reversal', 'Doubly Linked List Reversal', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Swaps each node’s prev and next pointers in one pass and updates head/tail.',
    misconception: 'True or False: Reversing a doubly linked list in-place requires O(n) auxiliary stack space.',
    correctBool: false,
  }),
  dsSpec('circular-linked-list-insertion', 'Circular Linked List Insertion', {
    time: 'O(1) with tail pointer', space: 'O(1)',
    keyIdea: 'Maintains the invariant that the tail node’s next pointer points back to head.',
    misconception: 'True or False: In a non-empty circular linked list, any node’s next pointer is NULL.',
    correctBool: false,
  }),
  dsSpec('circular-linked-list-deletion', 'Circular Linked List Deletion', {
    time: 'O(n) by key', space: 'O(1)',
    keyIdea: 'Handles single-node self-loop removal as well as relinking tail->next when head is deleted.',
    misconception: 'True or False: Deleting the only node in a circular linked list must set the list pointer to NULL.',
    correctBool: true,
  }),
  dsSpec('circular-linked-list-traversal', 'Circular Linked List Traversal', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Uses a do-while / stop-at-head condition rather than checking cur != NULL to avoid infinite loops.',
    misconception: 'True or False: Traversing a circular linked list with while (cur != NULL) terminates naturally.',
    correctBool: false,
  }),
  dsSpec('array-stack', 'Array-Based Stack', {
    time: 'O(1) push/pop', space: 'O(n) capacity',
    keyIdea: 'Enforces LIFO order using a top index into a contiguous array, guarding against overflow and underflow.',
    misconception: 'True or False: A stack follows First-In, First-Out (FIFO) ordering.',
    correctBool: false,
  }),
  dsSpec('linked-stack', 'Linked-List Stack', {
    time: 'O(1) push/pop', space: 'O(n)',
    keyIdea: 'Pushes and pops at the head of a singly linked list in O(1) time without fixed capacity limits.',
    misconception: 'True or False: Pushing and popping at the head of a linked list takes O(1) time.',
    correctBool: true,
  }),
  dsSpec('balanced-parentheses', 'Balanced Parentheses Checker', {
    time: 'O(n)', space: 'O(n)',
    keyIdea: 'Pushes opening brackets onto a stack and verifies each closing bracket matches the top opening bracket.',
    misconception: 'True or False: If the stack is non-empty after scanning the entire string, the brackets are balanced.',
    correctBool: false,
  }),
  dsSpec('postfix-evaluation', 'Postfix (RPN) Expression Evaluation', {
    time: 'O(n)', space: 'O(n)',
    keyIdea: 'Pushes operands onto a stack and pops the top two operands when an operator is read, respecting operand order (left op right).',
    misconception: 'True or False: For subtraction "5 3 -", the first popped value is the right operand (3), yielding 5 - 3 = 2.',
    correctBool: true,
  }),
  dsSpec('array-queue', 'Array-Based Queue', {
    time: 'O(1) enqueue (O(n) naive dequeue)', space: 'O(n)',
    keyIdea: 'Enforces FIFO order by enqueueing at rear and dequeueing from front.',
    misconception: 'True or False: A queue removes the most recently inserted element first.',
    correctBool: false,
  }),
  dsSpec('linked-queue', 'Linked-List Queue', {
    time: 'O(1) enqueue/dequeue', space: 'O(n)',
    keyIdea: 'Maintains both front and rear pointers so dequeue at front and enqueue at rear both run in O(1).',
    misconception: 'True or False: When the last element is dequeued from a linked queue, both front and rear must become NULL.',
    correctBool: true,
  }),
  dsSpec('circular-queue', 'Circular Queue (Ring Buffer)', {
    time: 'O(1) enqueue/dequeue', space: 'O(k) fixed',
    keyIdea: 'Wraps front and rear indices modulo capacity so freed slots at the start are reused without shifting.',
    misconception: 'True or False: Circular Queue requires shifting remaining elements left on every dequeue.',
    correctBool: false,
  }),
  dsSpec('queue-using-stacks', 'Queue Using Two Stacks', {
    time: 'O(1) amortized dequeue', space: 'O(n)',
    keyIdea: 'Pushes into an inbox stack and transfers to an outbox stack only when outbox is empty, reversing order to FIFO.',
    misconception: 'True or False: Every single dequeue operation in a two-stack queue takes O(n) worst-case, but amortized cost is O(1).',
    correctBool: true,
  }),
  dsSpec('array-deque', 'Array-Based Deque', {
    time: 'O(1) both ends', space: 'O(k)',
    keyIdea: 'Uses circular index arithmetic ((front - 1 + cap) % cap and (rear + 1) % cap) for O(1) push/pop at both ends.',
    misconception: 'True or False: A deque supports insertion and deletion at both front and rear.',
    correctBool: true,
  }),
  dsSpec('linked-deque', 'Linked-List Deque', {
    time: 'O(1) both ends', space: 'O(n)',
    keyIdea: 'Uses a doubly linked list with head and tail pointers for O(1) insertion and deletion at both ends.',
    misconception: 'True or False: A singly linked list without prev pointers can support O(1) popBack.',
    correctBool: false,
  }),
  dsSpec('floyd-cycle-detection', "Floyd's Cycle Detection (Tortoise & Hare)", {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Advances slow by 1 step and fast by 2 steps; if a cycle exists, they are guaranteed to meet inside the cycle.',
    misconception: "True or False: Floyd's cycle detection uses O(n) hash-set space to detect cycles.",
    correctBool: false,
  }),
  dsSpec('singly-linked-list-reversal', 'Singly Linked List Reversal', {
    time: 'O(n)', space: 'O(1) iterative',
    keyIdea: 'Walks with prev, cur, and next pointers, redirecting cur->next = prev at each node.',
    misconception: 'True or False: Iterative in-place singly linked list reversal uses O(1) auxiliary space.',
    correctBool: true,
  }),
];

export const DATA_STRUCTURES_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('dataStructures', s));
