# AlgoLens Phase 04 — Trees & Hashing Architecture (v3.0.0)

## 1. Unified Interactive Tree & Hashing Studio
- **Session Provider (`src/context/TreeStudioContext.jsx`)**: Persists committed structure state keyed by `studioFamily` (`binary-tree`, `bst`, `avl`, `red-black`, `heap`, `trie`, `range-query`, `hashing`) across route transitions.
- **Same-Tree Traversal Switching**: Switching between `binary-tree-preorder`, `binary-tree-inorder`, `binary-tree-postorder`, `binary-tree-level-order`, `binary-tree-height`, and `binary-tree-diameter` preserves exact node identities, values, topology, and simulated memory addresses (`0x1010`, ...) while resetting only traversal frames, output chips, highlights, and active source line.
- **Compatible Structure Switching**:
  - **BST Studio**: Preserves the current BST across Insertion, Deletion, Searching, and Validation.
  - **AVL Studio**: Preserves the current valid AVL tree across Insertion and Deletion.
  - **Trie Studio**: Preserves the current prefix tree across Insertion, Exact Searching, and Prefix Matching.
  - **Heap Studio**: Explicitly rebuilds the array-backed heap when switching between `min-heap`, `max-heap`, and `priority-queue`, displaying an explanatory notice.
  - **Hashing Studio**: Explicitly rebuilds the hash table from `logicalKeys` when switching collision-resolution strategies (`hash-separate-chaining`, `hash-linear-probing`, `hash-quadratic-probing`, `hash-double-hashing`).

## 2. Deterministic Engine & Animation Separation
- **Immutable Frames (`src/algorithms/trees/frameBuilder.js`)**: Algorithm engines (`binaryTreeOps.js`, `bstOps.js`, `avlOps.js`, `redBlackOps.js`, `heapOps.js`, `trieOps.js`, `rangeQueryOps.js`, `hashEngine.js`) emit deterministic snapshots without depending on CSS/DOM animation callbacks.
- **Layout Engine (`src/algorithms/trees/layoutEngine.js`)**: In-order slot assignment with topology-keyed memoization guarantees non-overlapping hierarchical coordinates for Binary, BST, AVL, Red-Black, Heap, Trie, and Segment trees.
- **Visual States**: Supports 13 distinct node visual states (`default`, `root`, `selected`, `current`, `discovered`, `visited`, `matched`, `inserted`, `pending-deletion`, `deleted`, `rotating`, `imbalanced`, `completed`) with borders, fills, glows, and badges.

## 3. Native & Source-Loading Architecture
- **Scoped Lazy Loader (`src/algorithms/trees/adapter.js`)**: Uses brace-expanded `import.meta.glob` scoped strictly to the 25 Phase 04 stems, avoiding unused non-Phase-04 loader thunks.
- **Multilingual Parity**: 125 new educational files under `implementations/{c,cpp,python,java,javascript}/` and 125 public APIs integrated into the 5 existing standalone libraries under `libraries/`.
- **Ownership & Safety**: C99 implementations validate allocations, perform complete tree/trie/chain cleanup, use `int64_t` for Segment/Fenwick sums and modular normalization, and expose `algolens_th_result_free`. C++17 implementations use `std::unique_ptr` RAII.
