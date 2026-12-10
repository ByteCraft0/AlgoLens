# AlgoLens P03 — Memory & Hardware Intelligence Report

**Product Version:** `5.0.0`
**Branch:** `feature/production-p02-architecture-performance`

## 1. Educational Scope & Accuracy Disclosure

AlgoLens P03 provides a **deterministic educational simulation** of memory layout, pointers, call stacks, CPU cache behavior, and operation-count profiling under a simplified C-like model (`DATA 0x1000+`, `HEAP 0x2000–0x6000`, `STACK 0x7000–0x8000`, `NULL 0x0000`).

It does **not** expose real JavaScript/V8 heap addresses, OS virtual memory, physical CPU cache counters, or nanosecond hardware timers. Unsupported algorithms explicitly render **Unavailable** rather than fabricating zero metrics.

## 2. Implemented Subsystems

- **Virtual Memory & Allocator (`src/hardware/memoryAllocator.js`):** Aligned block allocation, `baseAddress + index * elementSize` addressing, explicit release with coalesced first-fit free-region reuse, and controlled out-of-bounds / use-after-free / double-free diagnostics.
- **Pointer & Heap Explorer (`src/hardware/pointerTracker.js`):** Stable simulated node addresses, `next`/`prev`/`left`/`right` references, named stack pointers (`head`, `tail`, `curr`), `NULL (0x0000)` representation, and C-pointer vs Java/Python managed-reference disclosures.
- **Call Stack Visualizer (`src/hardware/callStackTracker.js`):** Synchronized frame push/pop, depth & max-depth tracking, arguments, locals, parent frames, and return values.
- **CPU Cache Simulator (`src/hardware/cacheSimulator.js`):** Configurable capacity, line size, associativity (Direct-Mapped, 2/4-Way Set-Associative, Fully Associative), LRU/FIFO replacement, Write-Back + Write-Allocate policy, and geometry validation.
- **Execution Profiler (`src/hardware/executionProfiler.js`):** Deterministic operation-count flame graph with inclusive/exclusive costs and clickable region inspection.
- **Hardware Laboratories:** `MemoryLayoutLabPage.jsx`, `StackHeapLabPage.jsx`, and `CpuCacheLabPage.jsx` lazy-loaded at `/labs/memory-layout`, `/labs/stack-heap`, and `/labs/cpu-cache`.

## 3. Performance & Playback Guarantees

- **Zero Startup Overhead:** `LazyMemoryExecutionTab.jsx` defers loading `MemoryExecutionView.jsx` and all simulation UI until the user clicks the **Memory** tab inside a workspace or navigates to a hardware lab route.
- **Deterministic Scrubbing:** `simulateHardwareStateAtStep` computes exact hardware state purely from `frames[0..stepIndex]` and settings, guaranteeing identical forward and backward playback without independent timers.
