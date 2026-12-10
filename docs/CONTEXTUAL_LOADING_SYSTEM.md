# Contextual Loading System — Option F (`P02.1`)

## 1. Architecture (`src/components/loading/`)

- **`loadingRegistry.js`:** Defines `LOADING_TIMING` (`SILENT_THRESHOLD_MS = 150`, `CONTEXTUAL_THRESHOLD_MS = 420`), `LOADING_META`, and `resolveLoadingVariant(pathname)`.
- **`AlgorithmLoadingAnimation.jsx`:** Zero-dependency CSS + SVG loading illustrations:
  - `AppInitializationLoader` (AlgoLens Logo Assembly)
  - `sorting` (Algorithm Pulse bars), `searching` (Search Space Reduction), `two-pointers` (Converging Pointers), `sliding-window` (Moving Window), `strings` (Pattern Matching), `data-structures` (Node Connection), `trees` (Branch Expansion), `hashing` (Hash Bucket Placement), `graphs` (Graph Network), `advanced` (Recursion Tree), `editor` (Terminal Initialization), `labs` (Parallel Execution).
- **`ContextualLoaders.jsx`:**
  - `NavigationLoadingProvider` + `NavigationProgress` (2.5 px top-header progress bar active only when pending operations exceed `150 ms`).
  - `DashboardSkeleton` & `ContentSkeleton`.
  - `ContextualRouteLoader` (cancels timers & clears pending tokens immediately on unmount/resolution so rapid navigation never leaks stuck loaders).
  - `LoadingErrorBoundary` (scoped dynamic-import recovery with `Retry loading`).

## 2. Accessibility & Reduced Motion

- All decorative `<svg>` shapes carry `aria-hidden="true"` and `focusable="false"`.
- Loader containers expose `role="status"`, `aria-busy="true"`, and `aria-live="polite"`.
- CSS keyframes pause/disable automatically under `.reduced-motion` and `@media (prefers-reduced-motion: reduce)`.
