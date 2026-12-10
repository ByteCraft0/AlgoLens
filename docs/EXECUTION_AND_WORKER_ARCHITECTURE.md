# Execution Engine & Web Worker Architecture (`P02.4` / `P02.5`)

## 1. Visualization Lifecycle & Memory Bounds

- **`src/engine/constants.js`:** Owns `PlaybackSpeed` and `ALLOWED_SPEEDS` independently so UI controls never import `VisualizationEngine.js`.
- **`src/engine/frameValidator.js`:** `sanitizeFrame()` shares frozen empty sentinel arrays/objects (`EMPTY_ARRAY`, `EMPTY_OBJECT`) for absent `activeIndices`, `pointers`, `highlights`, `auxData`, and `metadata.labels`—eliminating redundant per-frame allocations across 5,000-frame traces while preserving deterministic reverse playback and immutability.
- **`src/engine/VisualizationEngine.js`:** `destroy()` cancels playback timers, clears subscriber sets, sets `_isDestroyed = true`, and releases `this.frames = []`, `this.adapter = null`, and `this.currentInput = null`.
- **`src/utils/boundedCache.js`:** Provides LRU `createBoundedCache(maxEntries)` used across lazy loaders (`lazySearchingLoader.js`, `lazyTwoPointerLoader.js`, `trees/adapter.js`, `strings/adapter.js`, `dataStructures/adapter.js`) to cap in-memory retained modules across long navigation sessions.

## 2. Web Worker Infrastructure (`src/engine/worker/`)

```
comparisonLab.js (compareSortingAdaptersAsync)
  ├── Small workload (algos < 4 && len < 16) ──> Synchronous main thread (zero IPC overhead)
  └── Heavy workload (algos >= 4 || len >= 16) ─> workerClient.js (getSharedAlgorithmWorkerClient)
         ├── Validates request via workerContract.js (registered IDs only; zero eval)
         ├── Assigns monotonic requestId + supersedeKey token + AbortSignal + timeout
         ├── executionWorker.js (vite worker.format: 'es') -> loads sorting adapters & validates frames
         └── Fallback: runs asynchronously on main thread if Worker API is unavailable
```

### Key Guarantees (`workerContract.js`, `workerClient.js`, `executionWorker.js`)

1. **Strict Message Validation:** Only whitelisted `WorkerTaskType` (`execute-sorting`, `compare-sorting`, `cancel`) and registered adapter IDs are permitted—no dynamic or remote code execution.
2. **Stale-Response Protection:** Responses with mismatched or unknown `requestId` values, or superseded `supersedeKey` tokens, are discarded and settled cleanly.
3. **Cancellation & Timeout Recovery:** `AbortSignal` aborts and `cancelByKey()` calls post `CANCEL` messages to the worker; exceeded timeouts terminate stalled workers cleanly so queues cannot deadlock.
4. **Bounded Concurrency & Lifecycle Cleanup:** `MAX_CONCURRENT_WORKERS = 1` queues overlapping tasks without spawning unbounded worker threads; `SortingComparisonPage.jsx` cancels active comparisons (`AbortController` + `cancelByKey('sorting-comparison')`) on unmount or parameter change.
5. **Preserved Telemetry & Determinism:** Both worker and fallback paths execute identical `validateFrames(adapter.generateFrames(...))` logic, preserving `comparisons`, `swaps`, `reads`, `writes`, `shifts`, `maxRecursionDepth`, `maxActiveFrames`, `finalState`, and incompatibility skips.
