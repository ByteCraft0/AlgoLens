# P02 Architecture & Performance Engineering Report

**Product:** AlgoLens — The Instrument Bench (`v5.0.0`)
**Feature Branch:** `feature/production-p02-architecture-performance`
**Synchronized Baseline (`main`):** `8cddf0f8681a136717ec0d23afd29235e38d405f`

---

## 1. Executive Summary

P02 refactored AlgoLens's module boundaries, deferred non-critical dependencies from both initial startup and non-source workspace views, eliminated synchronous FLIP layout thrashing in the array visualizer, bounded adapter/storage caches, introduced a managed ES-module Web Worker pipeline for heavy sorting comparisons, batched local/cloud persistence without weakening isolation, and delivered reproducible bundle-budget and headless Chrome CDP measurement tooling.

All **916** existing tests remain passing alongside **15** new P02 regression tests (**56/56** test files, **931/931** tests passing), **0** ESLint warnings/errors, and **0** dependency vulnerabilities. All **184** curriculum algorithms, **920** native educational source files, and **5** standalone libraries remain intact and unmodified.

---

## 2. Key Architectural Findings & Remediations

| Area | Baseline Issue Discovered | Optimization / Fix Implemented |
|---|---|---|
| **Curriculum Metadata** | `curriculumMeta.js` pulled sorting, searching, two-pointer, sliding-window, string, DS, tree/hash, graph, and advanced catalogues plus `lessonLoader` into the landing chunk (`OverviewPage`, `RoadmapPage`, `AboutPage`, `LaboratoriesPage`). | Extracted lightweight `src/data/curriculumSummary.js` with verified static counts (`CURRICULUM_COUNTS`), decoupling all 10 family catalogues from root landing pages (`ProgressPage` lazy-loads `curriculumMeta.js` on mount). |
| **Circular / Heavy Imports** | `PlaybackControls` and `SettingsModal` imported `PlaybackSpeed`/`ALLOWED_SPEEDS` from full `VisualizationEngine.js`; `LazySortingWorkspace.jsx` imported monolithic `adapterLoader.js`; `AdvancedStudioContext.jsx` imported `contracts.js`. | Extracted `src/engine/constants.js`, routed `LazySortingWorkspace` directly through `lazySortingLoader.js`, and decoupled `AdvancedStudioContext.jsx` compatible group map from `contracts.js`. |
| **Data Structures Asset Glob** | `src/algorithms/dataStructures/adapter.js` used wildcard `implementations/*/*.ext` globs instead of exact 25-stem globs, bundling **all 184** native implementations across 5 languages into the DS chunk (**135.40 kB**). | Replaced wildcard globs with exact brace-expanded 25-stem globs, cutting `adapter-*.js` down to **20.59 kB** raw (`2.83 kB` gzip). |
| **Icon & Dependency Bloat** | `vite.config.js` forced all `lucide-react` icons into an eager `icons` chunk (`43.73 kB` raw); `package.json` retained unused `clsx`, `framer-motion`, and `tailwind-merge`. | Uninstalled the 3 unused packages and removed the forced `icons` manualChunk so Vite tree-shakes and collocates icons with their lazy route chunks. |
| **Root Modals & Inline Monaco** | `SearchModal` & `SettingsModal` bundled into `index.js`; `AlgorithmWorkspace.jsx` mounted eager `MonacoEditor` below the fold on every Sorting/Searching/Two-Pointer route (`2.31 MB` JS + `68.5 kB` CSS downloaded even without opening `Source`). | Lazy-loaded `SearchModal` and `SettingsModal` on first open in `AppShell.jsx`; added `deferEditor` mode to `SourceCodePanel.jsx` (rendering zero-dependency interactive line viewer below canvas while preserving instant Monaco load on the `Source` tab or clicking `Interactive Monaco`). |
| **Context & Visualizer Rerenders** | Studio contexts incremented unused `tick` state; `ArrayVisualizer` interleaved DOM reads/writes in FLIP `useLayoutEffect`; `BookmarkButton` re-read storage on every storage area event; `AdvancedStudioVisualizer` rendered unbounded tree SVG nodes. | Removed unused studio `tick` state; separated `ArrayVisualizer` FLIP into Pass 1 layout reads + Pass 2 transform writes + `memo`; scoped `BookmarkButton` listener by `detail.area`; added `rAF` throttling in `GraphStudioVisualizer`; windowed large recursion trees (`MAX_RENDERED_TREE_NODES = 80`) in `AdvancedStudioVisualizer`; batched `AlgorithmLibraryPage` (`48` cards + `IntersectionObserver`). |
| **Memory & Cache Lifecycle** | `frameValidator` allocated ~5 fresh empty objects/arrays per frame; loader `Map` caches were unbounded; `VisualizationEngine.destroy()` kept large `frames` arrays referenced; `SourceCodePanel` leaked Monaco text models on unmount. | Shared frozen empty sentinels in `sanitizeFrame`; added LRU `createBoundedCache` across loaders; cleared `frames/adapter/currentInput` in `VisualizationEngine.destroy()`; disposed Monaco models on unmount. |
| **Main-Thread Comparison Cost** | `compareSortingAdaptersAsync` ran all algorithms synchronously on the main UI thread. | Built `executionWorker.js` (`worker.format: 'es'`), `workerContract.js`, and `workerClient.js` with `requestId`, stale-response protection, `AbortSignal`, timeouts, `dispose()`, and main-thread fallback. |
| **Storage & Sync Chattiness** | Repeated `JSON.parse` on storage reads; duplicate `'activity'` dispatch on visit; full progress/bookmark upsert arrays instead of diffs; un-debounced preference pushes; duplicate session hydration (`INITIAL_SESSION` + `getSession()`). | Added raw-validated LRU `storageReadCache`, single event emission in `recordStoredActivity`, cross-tab `storage` listener, single-flight sync lock, delta-only upserts, bounded transient retry, 400 ms trailing debounced + deduplicated `schedulePreferencesPush` with `pagehide`/sign-out flush, and `hydratedSessionKeyRef` deduplication. |

---

## 3. Before & After Bundle Metrics (Vite Production Build)

| Metric | Baseline (`8cddf0f`) | P02 Optimized | Delta | Target Status |
|---|---|---|---|---|
| **Main App JS (`index-*.js`)** | `301.81 kB` raw / `73.04 kB` gz | **`203.34 kB` raw / `47.88 kB` gz** | **-98.47 kB (-32.6%)** | **PASS (`<= 220 kB` raw)** |
| **Vendor JS (`vendor-*.js`)** | `184.98 kB` raw / `61.06 kB` gz | `184.98 kB` raw / `61.06 kB` gz | 0 kB | Shared React runtime |
| **Icons (`icons-*.js`)** | `43.73 kB` raw / `7.94 kB` gz | **`0 kB` (eliminated)** | **-43.73 kB (-100%)** | Split across lazy routes |
| **Total Initial JS (`index+vendor+icons`)** | `530.52 kB` raw / `142.04 kB` gz | **`388.32 kB` raw / `108.94 kB` gz** | **-142.20 kB (-26.8%)** | **PASS (`<= 400 kB` raw & `<= 110 kB` gz)** |
| **Main CSS (`index-*.css`)** | `106.08 kB` raw / `17.73 kB` gz | `105.44 kB` raw / `17.64 kB` gz | -0.64 kB | **UNMET raw (`<= 85 kB`), `17.64 kB` gz** |
| **Deferred Supabase Chunk** | `233.16 kB` raw / `60.99 kB` gz | `233.16 kB` raw / `60.99 kB` gz | Deferred (`0 B` guest load) | **PASS** |
| **Deferred Monaco Chunk** | `2,312.01 kB` raw / `600.14 kB` gz | `2,312.01 kB` raw / `600.14 kB` gz | Deferred (`0 B` until Source) | **PASS** |
| **Dedicated ES Worker (`executionWorker`)** | N/A | `192.63 kB` raw | Loaded only on heavy compares | **PASS** |
| **DS Adapter Chunk (`dataStructures/adapter`)** | `135.40 kB` raw | **`20.59 kB` raw** | **-114.81 kB (-84.8%)** | **PASS** |
| **Production Build Modules / Time** | `3,455` / `22.18s` | `3,461` / `~20.4s`–`22s` | Minimal | New worker/util/test-free modules |

> **Main CSS Target (`<= 85 kB` raw) Note:** `index.css` compiles `105.44 kB` raw (**`17.64 kB` gzipped**). Approximately `25 kB` raw consists of `html.light .light\:*` variant selectors required to preserve AlgoLens's dual-theme design system across all 10 category palettes. Stripping dual-theme utilities was intentionally rejected to satisfy the visual preservation requirement.

---

## 4. Chrome CDP Production-Preview Comparison (`1440×900`)

Measured against `vite preview` via `scripts/perf-audit.mjs` (Chromium headless):

| Metric | Baseline (`8cddf0f`) | P02 After | Delta |
|---|---|---|---|
| Cold Guest Requests on `/` | `6` | **`5`** | `-1` request (`icons` chunk eliminated) |
| Initial JS Transferred (decoded / encoded, KiB) | `518.08 KiB` / `138.70 KiB` | **`379.22 KiB` / `106.38 KiB`** | **`-26.8%` raw / `-23.3%` gz** |
| Cold FCP / LCP | `500 ms` / `500 ms` | **`160 ms` / `160 ms`** | **`-68%`** |
| Warm FCP / LCP | `176 ms` / `176 ms` | **`80 ms` / `80 ms`** | **`-54.5%`** |
| CLS | `0.0000` | **`0`** | Preserved `<= 0.1` |
| Max Cold Startup Long Task | `116 ms` | **`58 ms`** | **`-50%`** |
| Monaco Loaded Before Clicking `Source` (across 12 routes) | Loaded on Sorting/Searching routes | **`false` (`0` requests)** | Deferred until `Source` tab |
| 50-Transition JS Heap Delta (`GC -> 50 nav -> GC`) | `+2.39 MB` (`12.25 -> 14.64 MB`) | **`+1.11 MB` (`11.76 -> 12.87 MB`)** | **`-53.6%` retained growth** |
| Viewport Overflow (`1920x1080`, `1440x900`, `768x1024`, `390x844`) | `0` | **`0`** | All 4 viewports pass |
| Console / Page Errors | `0` | **`0`** | Clean |

> **Tooling Disclosure:** Standalone `lighthouse` CLI is not installed in this environment, so Lighthouse numeric score (`>= 95`) and field INP are not claimed; instead, laboratory Chrome CDP metrics (`FCP`, `LCP`, `CLS`, long tasks, network transfers, and heap deltas) are reported directly above. Likewise, Emscripten (`emcc`) is unavailable locally, so `npm run test:wasm:strict` is reported as unavailable/skipped while `npm run test:wasm` (`11/11`) passes on JS fallback contracts.
