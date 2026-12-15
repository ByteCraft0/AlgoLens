/**
 * @file instrumentationRegistry.js
 * Authoritative Capability Manifest for AlgoLens P03 Memory & Hardware Intelligence.
 *
 * Explicitly declares which simulation subsystems (memory, pointers, callStack,
 * cache, profiling) are supported for each instrumented algorithm, avoiding any
 * fabricated hardware metrics on unsupported algorithms.
 */

export const CAPABILITY_STATUS = Object.freeze({
  SUPPORTED: 'supported',
  UNSUPPORTED: 'unsupported',
});

const CONTIGUOUS_ITERATIVE = Object.freeze({
  memory: true,
  pointers: false,
  callStack: false,
  cache: true,
  profiling: true,
  layoutModel: 'contiguous-array',
  languageModelNote:
    'Simulated C-like contiguous array (baseAddress + index * elementSize). Managed languages (Java/Python) may store object references rather than inline primitive structs.',
});

const CONTIGUOUS_RECURSIVE = Object.freeze({
  memory: true,
  pointers: false,
  callStack: true,
  cache: true,
  profiling: true,
  layoutModel: 'contiguous-array-recursive',
  languageModelNote:
    'Simulated C-like contiguous array in DATA/HEAP plus recursive STACK frames. Java/Python frames live on VM/interpreter call stacks.',
});

const LINKED_POINTER_MODEL = Object.freeze({
  memory: true,
  pointers: true,
  callStack: false,
  cache: true,
  profiling: true,
  layoutModel: 'heap-linked-nodes',
  languageModelNote:
    'Simulated non-contiguous HEAP node allocations with explicit C-like pointer addresses (0x0000 = NULL). Java/Python expose object references without raw addresses.',
});

const TREE_POINTER_RECURSIVE = Object.freeze({
  memory: true,
  pointers: true,
  callStack: true,
  cache: true,
  profiling: true,
  layoutModel: 'heap-tree-recursive',
  languageModelNote:
    'Simulated HEAP tree nodes (left/right child pointers) combined with recursive STACK frames.',
});

const GRAPH_TRAVERSAL_MODEL = Object.freeze({
  memory: true,
  pointers: false,
  callStack: true,
  cache: true,
  profiling: true,
  layoutModel: 'graph-state-arrays',
  languageModelNote:
    'Simulated contiguous vertex state arrays (visited/distance/parent) and traversal frontier accesses.',
});

const RECURSIVE_STUDIO_MODEL = Object.freeze({
  memory: true,
  pointers: false,
  callStack: true,
  cache: true,
  profiling: true,
  layoutModel: 'stack-and-state-array',
  languageModelNote:
    'Simulated recursion STACK frames plus state/DP table memory cells in a C-like model.',
});

export const INSTRUMENTATION_CAPABILITY_MANIFEST = Object.freeze({
  // Sorting (contiguous & recursive)
  'bubble-sort': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'sorting', name: 'Bubble Sort' },
  'insertion-sort': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'sorting', name: 'Insertion Sort' },
  'selection-sort': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'sorting', name: 'Selection Sort' },
  'merge-sort': { ...CONTIGUOUS_RECURSIVE, categoryKey: 'sorting', name: 'Merge Sort' },
  'quick-sort-lomuto': { ...CONTIGUOUS_RECURSIVE, categoryKey: 'sorting', name: 'Quick Sort (Lomuto)' },
  'quick-sort-hoare': { ...CONTIGUOUS_RECURSIVE, categoryKey: 'sorting', name: 'Quick Sort (Hoare)' },
  'heap-sort': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'sorting', name: 'Heap Sort' },

  // Searching (iterative vs recursive contrast)
  'linear-search': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'searching', name: 'Linear Search' },
  'binary-search-iterative': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'searching', name: 'Binary Search (Iterative)' },
  'binary-search-recursive': { ...CONTIGUOUS_RECURSIVE, categoryKey: 'searching', name: 'Binary Search (Recursive)' },
  'jump-search': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'searching', name: 'Jump Search' },

  // Linked Structures
  'singly-linked-list-traversal': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'Singly Linked List Traversal' },
  'singly-linked-list-insert-beginning': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'SLL Insert Beginning' },
  'singly-linked-list-insert-end': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'SLL Insert End' },
  'singly-linked-list-insert-position': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'SLL Insert Position' },
  'singly-linked-list-deletion': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'SLL Deletion' },
  'singly-linked-list-searching': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'SLL Searching' },
  'singly-linked-list-reversal': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'SLL Reversal' },
  'doubly-linked-list-insertion': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'DLL Insertion' },
  'doubly-linked-list-deletion': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'DLL Deletion' },
  'doubly-linked-list-traversal': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'DLL Traversal' },
  'doubly-linked-list-reversal': { ...LINKED_POINTER_MODEL, categoryKey: 'dataStructures', name: 'DLL Reversal' },

  // Trees & Hashing
  'binary-tree-preorder': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'Binary Tree Preorder' },
  'binary-tree-inorder': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'Binary Tree Inorder' },
  'binary-tree-postorder': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'Binary Tree Postorder' },
  'bst-insertion': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'BST Insertion' },
  'bst-searching': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'BST Searching' },
  'avl-tree-insertion': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'AVL Tree Insertion' },
  'avl-tree-deletion': { ...TREE_POINTER_RECURSIVE, categoryKey: 'trees', name: 'AVL Tree Deletion' },
  'hash-separate-chaining': { ...LINKED_POINTER_MODEL, categoryKey: 'hashing', name: 'Hash Separate Chaining' },
  'hash-linear-probing': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'hashing', name: 'Hash Linear Probing' },

  // Graphs
  'graph-bfs': { ...GRAPH_TRAVERSAL_MODEL, callStack: false, categoryKey: 'graphs', name: 'Breadth-First Search' },
  'graph-dfs': { ...GRAPH_TRAVERSAL_MODEL, categoryKey: 'graphs', name: 'Depth-First Search' },
  dijkstra: { ...GRAPH_TRAVERSAL_MODEL, callStack: false, categoryKey: 'graphs', name: "Dijkstra's Shortest Path" },

  // Advanced
  'fibonacci-recursion': { ...RECURSIVE_STUDIO_MODEL, categoryKey: 'advanced', name: 'Fibonacci (Recursion)' },
  'tower-of-hanoi': { ...RECURSIVE_STUDIO_MODEL, categoryKey: 'advanced', name: 'Tower of Hanoi' },
  'n-queens': { ...RECURSIVE_STUDIO_MODEL, categoryKey: 'advanced', name: 'N-Queens' },
  'fibonacci-dp': { ...CONTIGUOUS_ITERATIVE, categoryKey: 'advanced', name: 'Fibonacci (DP)' },
});

export function getInstrumentationCapability(algorithmId) {
  const entry =
    typeof algorithmId === 'string' &&
    Object.hasOwn(INSTRUMENTATION_CAPABILITY_MANIFEST, algorithmId)
      ? INSTRUMENTATION_CAPABILITY_MANIFEST[algorithmId]
      : null;
  if (!entry) {
    return {
      supported: false,
      algorithmId,
      memory: false,
      pointers: false,
      callStack: false,
      cache: false,
      profiling: false,
      layoutModel: 'unsupported',
      reason:
        'Hardware & memory instrumentation is not yet verified for this algorithm. AlgoLens does not fabricate memory addresses or stack frames without deterministic trace support.',
    };
  }
  return {
    supported: true,
    algorithmId,
    ...entry,
  };
}

export function getInstrumentedAlgorithmIds() {
  return Object.keys(INSTRUMENTATION_CAPABILITY_MANIFEST);
}
