# Systems Simulation Models & Assumptions

1. **Trie Autocomplete**: Bounded to 500 words and 48 chars/word. Normalization strips characters outside `[a-z0-9_-]`. Autocomplete complexity is `O(p + subtrie enumeration)`, not `O(1)`.
2. **Route Planner**: Grids bounded to `16×16`. A* uses Manhattan (4-dir) or Octile (8-dir) on uniform grids, and `h = 0` on user-editable weighted road graphs because geometric pixel distance is not guaranteed admissible for arbitrary weights. Negative edge weights are explicitly rejected.
3. **Consistent Hashing**: 32-bit ring `[0, 2^32 - 1]` with bounded servers (24), vnodes/server (64), and keys (400). Simulates partitioning logic only, not network consensus or replication.
4. **LRU Cache**: Application-level software cache (`Map` + Doubly Linked List), distinct from P03's set-associative CPU hardware cache. Capacity bounded to `[0, 16]`. Hit rate displays `N/A` when 0 accesses have occurred.
