# AlgoLens Memory Simulation Architecture

## Module Boundaries (`src/hardware/`)

| Module | Responsibility |
|---|---|
| `memoryEvents.js` | Deterministic event types, region constants (`DATA`, `HEAP`, `STACK`), data-type sizes (`int32`, `int64`, `char`), hex formatting |
| `memoryAllocator.js` | `SimulatedMemoryAllocator`: aligned non-overlapping allocation, free-list coalescing/reuse, bounds & use-after-free diagnostics |
| `pointerTracker.js` | `PointerTracker`: stable heap node addresses, pointer fields, named stack pointers, reassignment highlighting |
| `callStackTracker.js` | `CallStackTracker`: nested stack frames, depth/maxDepth metrics, arguments, locals, return values |
| `cacheSimulator.js` | `CacheSimulator` & `validateCacheConfig`: Direct-Mapped / Set-Associative / Fully Associative cache with LRU/FIFO |
| `executionProfiler.js` | `ExecutionProfiler`: deterministic operation-count flame graph and per-function inclusive/exclusive aggregation |
| `instrumentationRegistry.js` | Authoritative capability manifest (`INSTRUMENTATION_CAPABILITY_MANIFEST`) |
| `memoryFrameAdapter.js` | `simulateHardwareStateAtStep`: deterministic frame-to-hardware state synchronization |

## Playback Synchronization

- No independent `setInterval`/`requestAnimationFrame` loops exist inside `src/hardware/`.
- State at `stepIndex` is derived deterministically from `frames[0..stepIndex]`, guaranteeing exact forward, backward, pause, restart, and timeline-scrub equivalence.
