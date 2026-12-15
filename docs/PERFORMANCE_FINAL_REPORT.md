# Performance Final Report

## 1. Bundle Budget Verification

Measured via `npm run build` and `node scripts/check-bundle-budgets.mjs` (post-P07.4):

| Metric | Budget / Target | Measured | Status |
| --- | --- | --- | --- |
| Main Entry JS (raw) | ≤ 220 KiB | `122.30 KiB` (`32.20 KiB` gzip) | PASS |
| Initial JS Total (raw) | ≤ 400 KiB | `303.02 KiB` | PASS |
| Initial JS Total (gzip) | ≤ 110 KiB | `91.77 KiB` | PASS |
| Forbidden Initial Chunks | 0 | `[]` (`monaco`, `supabase`, `wasm`, `pyodide`, workspaces deferred) | PASS |
| Main CSS (raw) | 85 KiB target | `113.41 KiB` raw (`18.58 KiB` gzip) | Unmet target (28.41 KiB gap from dual-theme Tailwind utilities) |

## 2. Heavy-Module & Runtime Isolation

- `/race`, `/stress-test`, and `/code-studio` are lazy-loaded via `React.lazy` in `src/App.jsx`.
- `@monaco-editor/react` and `monaco-editor` remain isolated in the deferred `monaco` chunk (`2,257.82 KiB` raw, `584.06 KiB` gzip) and are never loaded on initial dashboard/login startup.
- Pyodide `v0.27.4` (`pythonSandboxClient.js`) is `0 KiB` in the initial bundle and is lazy-loaded from CDN only when Python execution is explicitly requested.
- `supabase` remains isolated in its deferred chunk (`227.70 KiB` raw, `59.41 KiB` gzip).

## 3. Real-Browser Runtime Measurements (`npm run audit:perf`)

Measured in headless Chromium against the production `dist/` bundle:
- **Cold Unauthenticated Startup**: `FCP = 184 ms`, `LCP = 368 ms`, `CLS = 0`, `longTasks = []`, `overflow = false`, `protectedDashboardFlashed = false`.
- **Warm Unauthenticated Startup**: `FCP = 88 ms`, `LCP = 172 ms`, `CLS = 0`.
- **Authenticated Multi-Route Audit**: `14` routes visited, `anyRouteOverflow = false`, `allRoutesHaveHeading = true`, `deferredMonaco` (`beforeSourceTab: false`, `afterSourceTab: true`), `0` console/page errors.
- **50-Transition Navigation Stability**: `heapBeforeMb = 11.95 MB`, `heapAfterMb = 12.84 MB` (`deltaMb = 0.89 MB`).
- P06 and P07 offload execution to dedicated Web Workers with `worker.terminate()` cleanup on route unmount.
