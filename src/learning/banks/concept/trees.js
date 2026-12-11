/**
 * @file trees.js
 * Concept quiz bank for Trees (21 algorithms × 3 = 63 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function treeSpec(id, name, { time, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the traversal or structural invariant of ${name}.`,
      q: `Which statement accurately describes ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It requires all nodes to have degree exactly 3.' },
        { id: 'c', label: 'It sorts tree nodes in a hash table before every step.' },
        { id: 'd', label: 'It always runs in O(1) worst-case time.' },
      ],
      correct: 'a',
      hints: [
        `Recall the ordering or balance rule of ${name}.`,
        'Focus on how children/subtrees are visited or updated.',
        'Eliminate options inventing unrelated structures.',
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Analyze time and auxiliary space complexity of ${name}.`,
      q: `What are the time and space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Space ${space}` },
        { id: 'b', label: 'Time O(n!), Space O(n²)' },
        { id: 'c', label: 'Time O(1), Space O(2ⁿ)' },
      ],
      correct: 'a',
      hints: [
        'Consider tree height h (O(log n) balanced, O(n) skewed) or node count n.',
        'Account for recursion stack or auxiliary structure.',
        'Compare against factorial and exponential distractors.',
        `Time ${time}, Space ${space}.`,
      ],
      exp: `${name}: ${time} time, ${space} space.`,
    },
    misconceptionQ: {
      obj: `Verify key invariants and misconceptions of ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        'Test on a skewed tree, empty tree, or duplicate keys.',
        'Check whether balance or BST ordering guarantees hold.',
        'Evaluate the claim carefully.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  treeSpec('binary-tree-preorder', 'Binary Tree Preorder Traversal', {
    time: 'O(n)', space: 'O(h) stack',
    keyIdea: 'Visits Root, then Left subtree, then Right subtree.',
    misconception: 'True or False: Preorder traversal always outputs a Binary Search Tree in ascending sorted order.',
    correctBool: false,
  }),
  treeSpec('binary-tree-inorder', 'Binary Tree Inorder Traversal', {
    time: 'O(n)', space: 'O(h) stack',
    keyIdea: 'Visits Left subtree, then Root, then Right subtree.',
    misconception: 'True or False: Inorder traversal of a valid Binary Search Tree yields keys in non-decreasing sorted order.',
    correctBool: true,
  }),
  treeSpec('binary-tree-postorder', 'Binary Tree Postorder Traversal', {
    time: 'O(n)', space: 'O(h) stack',
    keyIdea: 'Visits Left subtree, then Right subtree, then Root — useful for bottom-up deletion and expression trees.',
    misconception: 'True or False: Postorder traversal visits a parent node before its children.',
    correctBool: false,
  }),
  treeSpec('binary-tree-level-order', 'Binary Tree Level-Order (BFS)', {
    time: 'O(n)', space: 'O(w) queue (up to n/2)',
    keyIdea: 'Uses a FIFO queue to visit nodes depth-by-depth from root downward.',
    misconception: 'True or False: Level-order traversal uses a LIFO stack by default.',
    correctBool: false,
  }),
  treeSpec('binary-tree-height', 'Binary Tree Height', {
    time: 'O(n)', space: 'O(h) stack',
    keyIdea: 'Computes 1 + max(height(left), height(right)) recursively.',
    misconception: 'True or False: Computing the height of an arbitrary binary tree requires visiting every node.',
    correctBool: true,
  }),
  treeSpec('binary-tree-diameter', 'Binary Tree Diameter', {
    time: 'O(n)', space: 'O(h) stack',
    keyIdea: 'Tracks the longest path between any two nodes by combining leftHeight + rightHeight at each node in one DFS.',
    misconception: 'True or False: The diameter of a binary tree must always pass through the root node.',
    correctBool: false,
  }),
  treeSpec('bst-insertion', 'BST Insertion', {
    time: 'O(h) (O(log n) avg, O(n) worst)', space: 'O(1) iter / O(h) rec',
    keyIdea: 'Walks left if key < node->val and right if key > node->val, attaching the new leaf at the first NULL child.',
    misconception: 'True or False: Inserting already-sorted keys into an unbalanced BST produces O(log n) height.',
    correctBool: false,
  }),
  treeSpec('bst-deletion', 'BST Deletion', {
    time: 'O(h)', space: 'O(1) iter / O(h) rec',
    keyIdea: 'Handles 0-child, 1-child, and 2-child cases; for 2 children, replaces with the inorder successor (or predecessor).',
    misconception: 'True or False: When deleting a BST node with two children, replacing it with its inorder successor preserves the BST invariant.',
    correctBool: true,
  }),
  treeSpec('bst-searching', 'BST Searching', {
    time: 'O(h)', space: 'O(1) iter / O(h) rec',
    keyIdea: 'Discards one entire subtree at each comparison using the BST ordering property.',
    misconception: 'True or False: Unbalanced BST search guarantees O(log n) worst-case time.',
    correctBool: false,
  }),
  treeSpec('bst-validation', 'BST Validation', {
    time: 'O(n)', space: 'O(h) stack',
    keyIdea: 'Verifies every node lies strictly within the (min, max) range inherited from all its ancestors.',
    misconception: 'True or False: Checking only left->val < root->val < right->val at each node is sufficient to validate a BST.',
    correctBool: false,
  }),
  treeSpec('avl-tree-insertion', 'AVL Tree Insertion', {
    time: 'O(log n)', space: 'O(log n)',
    keyIdea: 'Maintains |height(left) - height(right)| <= 1 at every node using LL, RR, LR, and RL rotations.',
    misconception: 'True or False: An AVL tree guarantees O(log n) worst-case height.',
    correctBool: true,
  }),
  treeSpec('avl-tree-deletion', 'AVL Tree Deletion', {
    time: 'O(log n)', space: 'O(log n)',
    keyIdea: 'Performs standard BST deletion and rebalances ancestors back toward the root, possibly requiring multiple rotations.',
    misconception: 'True or False: Unlike insertion, AVL deletion may require O(log n) rotations up to the root.',
    correctBool: true,
  }),
  treeSpec('red-black-tree-insertion', 'Red-Black Tree Insertion', {
    time: 'O(log n)', space: 'O(log n)',
    keyIdea: 'Balances via node coloring (red/black) and at most 2 rotations per insertion to keep black-height uniform.',
    misconception: 'True or False: Red-Black trees are generally less strictly height-balanced than AVL trees, trading slightly taller paths for fewer rotations.',
    correctBool: true,
  }),
  treeSpec('min-heap', 'Binary Min-Heap', {
    time: 'O(log n) push/pop, O(n) heapify', space: 'O(n) array',
    keyIdea: 'Stores a complete binary tree in an array where every parent key is <= its children’s keys.',
    misconception: 'True or False: Finding the maximum element in a Min-Heap takes O(1) time.',
    correctBool: false,
  }),
  treeSpec('max-heap', 'Binary Max-Heap', {
    time: 'O(log n) push/pop, O(n) heapify', space: 'O(n) array',
    keyIdea: 'Stores a complete binary tree in an array where every parent key is >= its children’s keys.',
    misconception: 'True or False: Building a heap bottom-up (Floyd’s heapify) from an arbitrary array takes O(n) time.',
    correctBool: true,
  }),
  treeSpec('priority-queue', 'Priority Queue (Binary Heap)', {
    time: 'O(log n) enqueue/extract', space: 'O(n)',
    keyIdea: 'Always extracts the highest-priority element in O(log n) rather than FIFO arrival order.',
    misconception: 'True or False: Peek (reading the highest-priority element without removing it) takes O(1) time in a heap-backed Priority Queue.',
    correctBool: true,
  }),
  treeSpec('trie-insertion', 'Trie Insertion', {
    time: 'O(L) word length', space: 'O(L · Σ) worst per word',
    keyIdea: 'Walks or creates character edges from the root for each character of the key and marks the final node terminal.',
    misconception: 'True or False: Trie insertion time depends on the total number of words already stored rather than word length L.',
    correctBool: false,
  }),
  treeSpec('trie-searching', 'Trie Searching', {
    time: 'O(L)', space: 'O(1) aux',
    keyIdea: 'Follows character edges for length L and returns true only if the path exists AND the final node is marked terminal.',
    misconception: 'True or False: Reaching a non-null node at the end of a query string in a Trie guarantees the full word was inserted.',
    correctBool: false,
  }),
  treeSpec('trie-prefix-matching', 'Trie Prefix Matching', {
    time: 'O(p + k) (prefix + output)', space: 'O(k) output',
    keyIdea: 'Navigates to the prefix node in O(p) and traverses its subtrie to enumerate matching words.',
    misconception: 'True or False: Enumerating all words matching a prefix in a Trie is O(1) regardless of how many words match.',
    correctBool: false,
  }),
  treeSpec('segment-tree', 'Segment Tree', {
    time: 'O(n) build, O(log n) query/update', space: 'O(4n)',
    keyIdea: 'Stores aggregate summaries over recursively halved array intervals [l, r] for fast range queries and point/range updates.',
    misconception: 'True or False: A Segment Tree supports both range queries and point updates in O(log n) time.',
    correctBool: true,
  }),
  treeSpec('fenwick-tree', 'Fenwick Tree (Binary Indexed Tree)', {
    time: 'O(log n) update/prefix query', space: 'O(n)',
    keyIdea: 'Uses lowest set bit (i & -i) to maintain partial prefix sums in an array of size n + 1.',
    misconception: 'True or False: A standard Fenwick Tree uses roughly half the memory of a Segment Tree (O(n) vs O(4n)).',
    correctBool: true,
  }),
];

export const TREES_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('trees', s));
