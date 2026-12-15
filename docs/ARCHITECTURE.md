# AlgoLens system architecture — v5.0.0

Development version 5.0.0 — release candidate, 2026-12-13. No official release or public deployment is claimed. Public registration remains closed. Java execution is restricted to controlled local development. The P08.21 gate matrix and this release documentation supersede conflicting historical reports.

## System overview

```mermaid
flowchart TD
  UI[React application / HashRouter] --> Auth[Supabase Auth]
  UI --> Engine[Deterministic visualization engine]
  Engine --> Adapters[Algorithm adapters and frames]
  UI --> Learn[Practice and simulated hardware]
  UI --> Studio[Monaco Developer Studio]
  Studio --> Workers[Workers and isolated runtime documents]
  Workers --> Assets[Integrity-checked runtime assets]
  UI --> Local[Account-scoped browser storage]
  UI --> Sync[Cloud sync]
  Sync --> DB[Supabase PostgreSQL and private avatars]
  UI --> Delete[Account deletion Edge Function]
  Delete --> DB
```

The visualization engine replays validated immutable execution frames independently of React. Native educational sources are distinct from visualization adapters; standalone libraries reuse or adapt those sources and do not require the UI. Ten WASM pilots support fallback to JavaScript. Practice, memory simulation, race and stress tests use educational models, not measurements of physical hardware. Developer Studio uses local execution, not a required remote compiler gateway. Code projects and personal coding analytics are device-local. Supported account records synchronize with Supabase when enabled. Authentication is required for protected routes; route guards are not a database authorization boundary. Server-side RLS and storage policies enforce ownership.

## Repository boundaries

`src/engine/` playback and contracts; `src/algorithms/` adapters and source registry; `src/codestudio/` editor and educational execution; `src/execution/` runtime adapters; `implementations/` educational sources; `libraries/` standalone libraries and contracts; `supabase/` migrations and privileged functions; `public/` static assets and host headers; `scripts/` verification.

## Current inventory

| Inventory | Count |
|---|---:|
| Canonical algorithms | 184 |
| Workspaces (including engine demo) | 185 |
| Educational sources / public library APIs | 920 each |
| Standalone libraries | 5 |
| WASM pilots | 10 |
| Interactive labs (9 comparison + 9 dedicated) | 18 |
| Hardware-instrumented algorithms | 36 |
| Dynamic prediction algorithms (prior inventory) | 28 |
| Unique learning challenges (loader count) | 1,004 |

## Runtime limits

Public Java execution remains disabled: WasmGC object heap has no enforceable browser byte ceiling. C/C++ compiler host memory is not fully bounded either. Runtime timeouts and sandboxing reduce risk but do not guarantee resource safety. Educational JS is a subset, not arbitrary JavaScript. Runtime assets require network access on first installation. CSS raw target (85 KB) and coverage goals remain unmet. Hosted production headers, runtime acceptance, email delivery and final CI remain pending.

## Historical reference

See [foundation report](PHASE_00_REPORT.md), [visualization engine](VISUALIZATION_ENGINE.md), [native library architecture](NATIVE_LIBRARY_ARCHITECTURE.md), [runtime security](P08_RUNTIME_SECURITY_ARCHITECTURE.md), [release gates](P08_FINAL_RELEASE_GATE_MATRIX.md) and [documentation index](INDEX.md).
