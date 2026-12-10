# AlgoLens Performance Budgets (`P02.7`)

## 1. Automated Bundle Budgets (`scripts/check-bundle-budgets.mjs`)

Run after `npm run build` via:

```bash
npm run check:budgets
```

| Budget Item | Target | Current Measured (Vite decimal kB / binary KiB) | Status |
|---|---|---|---|
| **Main Application JS (`index-*.js`)** | `<= 220 kB` raw | **`203.34 kB`** (`198.58 KiB`) raw / **`47.88 kB`** (`46.53 KiB`) gz | **PASS** |
| **Total Initial JS (`index` + `vendor`)** | `<= 400 kB` raw | **`388.32 kB`** (`379.22 KiB`) raw | **PASS** |
| **Total Initial JS Gzip** | `<= 110 kB` gzip | **`108.94 kB`** (`106.08 KiB`) gz | **PASS** |
| **Deferred Chunks in Initial HTML** | `0` forbidden chunks (`monaco`, `supabase`, `wasm`, workspaces) | **`0`** (`forbiddenInitialChunks: []`) | **PASS** |
| **Main CSS (`index-*.css`)** | `<= 85 kB` raw | **`105.44 kB`** (`102.97 KiB`) raw / **`17.64 kB`** (`16.97 KiB`) gz | **UNMET raw (explained)** |

> **Why Main CSS exceeds 85 kB raw:** Dark and Light Instrument Bench themes share utilities compiled alongside Tailwind's `html.light .light\:*` variant rules across all 10 algorithm category color palettes. Gzipped wire weight is **17.64 kB**. Pass `--strict-css` to `scripts/check-bundle-budgets.mjs` when testing strict CSS thresholds.

## 2. Runtime & Responsiveness Targets (`scripts/perf-audit.mjs`)

| Metric | Target | Observed Chrome CDP (`1440×900`) | Status |
|---|---|---|---|
| **Largest Contentful Paint (LCP)** | `<= 2.5 s` | **`160 ms`** (cold), **`80 ms`** (warm) | **PASS** |
| **Cumulative Layout Shift (CLS)** | `<= 0.1` | **`0`** | **PASS** |
| **Startup Long Tasks** | Minimize blocking | `1` task (`58 ms`, down from `116 ms`) | **Improved** |
| **Guest Startup Network Isolation** | `0` Monaco/Supabase/WASM | **`0` requests** | **PASS** |
| **Monaco Deferral Across Workspaces** | `0` requests before `Source` tab | **`0` requests** across 12 routes | **PASS** |
| **50-Transition JS Heap Retention** | No unbounded growth | **`+1.11 MB`** (`11.76 -> 12.87 MB`) | **PASS** |
| **Lighthouse Score / Field INP** | `>= 95` / `<= 200 ms` | Not measured (Lighthouse CLI & field RUM unavailable) | **Unavailable locally** |
