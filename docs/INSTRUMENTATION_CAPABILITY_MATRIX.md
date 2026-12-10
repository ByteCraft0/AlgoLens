# AlgoLens P03 Instrumentation Capability Matrix

All 36 instrumented algorithms below are explicitly registered in `src/hardware/instrumentationRegistry.js`. Unlisted algorithms return `supported: false` and render an explicit **Unavailable** educational notice rather than fabricating metrics.

| Algorithm ID | Category | Memory | Pointers | Call Stack | Cache | Profiling |
|---|---|---|---|---|---|---|
| `bubble-sort`, `insertion-sort`, `selection-sort`, `heap-sort` | Sorting | Yes | — | — | Yes | Yes |
| `merge-sort`, `quick-sort-lomuto`, `quick-sort-hoare` | Sorting | Yes | — | Yes | Yes | Yes |
| `linear-search`, `binary-search-iterative`, `jump-search` | Searching | Yes | — | — | Yes | Yes |
| `binary-search-recursive` | Searching | Yes | — | Yes | Yes | Yes |
| `singly-linked-list-*` (7), `doubly-linked-list-*` (4) | Linked Structures | Yes | Yes | — | Yes | Yes |
| `binary-tree-preorder`, `binary-tree-inorder`, `binary-tree-postorder` | Trees | Yes | Yes | Yes | Yes | Yes |
| `bst-insertion`, `bst-searching`, `avl-tree-insertion`, `avl-tree-deletion` | Trees | Yes | Yes | Yes | Yes | Yes |
| `hash-separate-chaining` | Hashing | Yes | Yes | — | Yes | Yes |
| `hash-linear-probing` | Hashing | Yes | — | — | Yes | Yes |
| `graph-bfs`, `dijkstra` | Graphs | Yes | — | — | Yes | Yes |
| `graph-dfs` | Graphs | Yes | — | Yes | Yes | Yes |
| `fibonacci-recursion`, `tower-of-hanoi`, `n-queens` | Advanced | Yes | — | Yes | Yes | Yes |
| `fibonacci-dp` | Advanced | Yes | — | — | Yes | Yes |
