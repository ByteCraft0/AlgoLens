# Performance Final Report

## 1. Bundle Budget Verification

Measured via `npm run build` and `node scripts/check-bundle-budgets.mjs` (baseline & post-P06/P07):

| Metric | Budget / Target | Measured | Status |
| --- | --- | --- | --- |
| Main Entry JS (raw) | ≤ 220 KiB | ~114.30 KiB (re-verified in final build) | PASS |
| Initial JS Total (raw) | ≤ 400 KiB | ~295.00 KiB (re-verified in final build) | PASS |
| Initial JS Total (gzip) | ≤ 110 KiB | ~89.31 KiB (re-verified in final build) | PASS |
| Forbidden Initial Chunks | 0 | `[]` (`monaco`, `supabase`, `wasm`, workspaces deferred) | PASS |
| Main CSS (raw) | 85 KiB target | ~110.51 KiB raw (~18.17 KiB gzip) | Unmet target (dual-theme Tailwind utilities) |

## 2. Heavy-Module Isolation

- `/race`, `/stress-test`, and `/code-studio` are lazy-loaded via `React.lazy` in `src/App.jsx`.
- `@monaco-editor/react` and `monaco-editor` remain isolated in the deferred `monaco` chunk (~2.26 MiB raw, ~584 KiB gzip) and are never loaded on initial dashboard/login startup.
- P06 and P07 offload execution to dedicated Web Workers with `worker.terminate()` cleanup on route unmount.
