# AlgoLens Data Structure Architecture (Phase 03 — v2.0.0)

## 1. Overview
Phase 03 transforms AlgoLens into an interactive pointer-based and linear data structures learning environment while preserving all 89 prior algorithms (445 implementations) and 10 WebAssembly pilot integrations.

## 2. Shared Visualization Engine (`src/algorithms/dataStructures/`)
Instead of 25 separate visualizers, Phase 03 uses one shared data structure visualization engine:
- `contracts.js` — Shared resource limits (`DS_LIMITS`), modes (`DSMode`), operation types (`DSOperationType`), normalized results, and 32-bit integer validation.
- `nodeModel.js` — Stable node identities (`node-1`, `node-2`, ...) independent of node values, deterministic simulated memory addresses (`0x1010`, `0x1020`, ...), and immutable visual snapshots.
- `invariants.js` — Reusable structural invariant validators (reachable count === size, head/tail consistency, null/circular termination, reciprocal `next`/`prev` links, valid array stack/queue/deque indices).
- `linkedOperations.js` & `linearStructures.js` — Genuine node-based linked lists, array/linked stacks, balanced parentheses, safe postfix evaluation (no `eval`, 32-bit signed integer checks, truncation toward zero), linear/circular/linked/two-stack queues, array/linked deques, Floyd's cycle detection (by node identity), and iterative 3-pointer reversal.
- `frameBuilder.js` — Bounded, immutable step-by-step frame generation.
- `adapter.js` — Lazy `import.meta.glob(..., { query: '?raw' })` loader keeping all 125 new native source files out of the main bundle.

## 3. UI Components
- `DataStructureVisualizer.jsx` — Supports linked lists (singly, doubly, circular, Floyd cycle), array slots (stack, linear queue, circular queue, array deque), two-stack queue, and expression evaluation.
- `MemoryInspectorPanel.jsx` — Collapsible simulated memory inspector table with frame-change highlighting and an explicit educational note distinguishing simulated deallocation from JS/Python/Java garbage collection.
- `DataStructureWorkspacePage.jsx` — Interactive Operation Workbench with committed state separated from playback frames (commits exactly once; scrubbing/replay never mutates committed state).
- `DataStructureLaboratoryPage.jsx` — Side-by-side comparison for 1–3 compatible structures using equivalent operation sequences and algorithmic operation counts.

## 4. Native Libraries & Memory Ownership
All 25 entries are implemented in C99, C++17, Python 3, Java 17, and JavaScript ESM under `implementations/` and exposed via `libraries/{c,cpp,python,java,javascript}`:
- **C99**: Explicit `malloc`/`free` with allocation failure cleanup; circular lists and Floyd cycle fixtures free every node once; callers free `algolens_ds_result_t` via `algolens_ds_result_free`.
- **C++17**: RAII ownership (`std::unique_ptr` / arena ownership for cyclic structures) avoiding ownership cycles and leaks.
- **Java 17 / Python 3 / JS ESM**: Genuine node objects with `next`/`prev` references and input validation.
