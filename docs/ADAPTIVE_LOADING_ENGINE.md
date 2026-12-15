# AlgoLens — Adaptive Loading Engine (P07.4)

## 1. Architecture & Consolidation

The P07.4 Adaptive Loading Engine (`src/loading/adaptiveLoadingEngine.js`, `src/loading/AdaptiveLoadingContext.jsx`, `src/loading/routePreloader.js`) consolidates AlgoLens' contextual loading system (`loadingRegistry.js`, `ContextualLoaders.jsx`, `AlgorithmLoadingAnimation.jsx`) into a unified application-wide contract.

## 2. Five Loading Levels

| Level | Name | Threshold | Behavior |
| --- | --- | --- | --- |
| **0** | Instant | `< 150 ms` | Immediate update; zero skeletons or spinners |
| **1** | Micro Feedback | `150–420 ms` | Top-header 2.5px `NavigationProgress` or component-level indicator |
| **2** | Structural | `> 420 ms` | Destination-specific skeletons (`DashboardSkeleton`, `ContentSkeleton`, `AlgorithmLoadingAnimation`) |
| **3** | Execution | Active job | Genuine execution stages (`Initializing`, `Processing`), elapsed time, cancellable (`Stop`), zero fake percentages (`progress: null` when unavailable) |
| **4** | Recovery | Failure / Timeout / Cancel | Understandable diagnostics, safe retry, preserved user code/input |

## 3. Nine Unified Operation States

`idle` → `scheduled` → `loading` / `initializing` / `processing` → `completed` / `failed` / `cancelled` / `timed_out`.
Stale updates after terminal states (`completed`, `cancelled`) are automatically ignored.

## 4. Selective Route Preloading (`routePreloader.js`)

- Preloads high-value routes (`/algorithms`, `/practice`) via `requestIdleCallback` only after authentication.
- Respects `navigator.connection.saveData`, `2g`/`slow-2g` connections, and hidden browser tabs (`document.hidden`).
- Never preloads Monaco Editor or Pyodide runtime assets without explicit user action.
