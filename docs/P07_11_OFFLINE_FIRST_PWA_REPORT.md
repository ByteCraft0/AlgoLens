# P07.11 — Offline-First and PWA Architecture Report

## Implemented Capabilities
1. **PWA Manifest & Icon (`public/manifest.webmanifest`, `public/algolens-icon.svg`, `index.html`)**:
   - GitHub Pages subpath-compatible `./` `start_url` and `scope`, `standalone` display, and AlgoLens `#0D1117` theme.
2. **Scoped Service Worker (`public/sw.js`, `src/offline/swPolicy.js`)**:
   - Strict allowlist caching same-origin shell assets and Vite worker chunks (`clangCompiler.worker`, `wasmExecution.worker`, `javaRuntime.worker`).
   - Explicitly excludes Supabase `/auth/`, `/rest/`, `/functions/`, and requests with `Authorization` headers.
   - Safe update lifecycle (`SKIP_WAITING` only upon user confirmation via `ConnectivityStatusBar`).
3. **Honest Offline Runtime Status (`src/offline/offlineRuntimeStatus.js`)**:
   - Distinguishes `offline-verified` (IndexedDB toolchain + active Service Worker), `cached-assets-only`, `http-cache-dependent` (Pyodide), `not-installed`, and `unavailable`.
4. **Validated Project Archive & Recovery (`src/offline/projectArchive.js`, `src/offline/projectRecovery.js`)**:
   - Enforces archive size (512 KB), file count (20), path traversal rejection, and duplicate filename rejection.
   - Account-scoped debounced recovery snapshots that never overwrite newer saved projects.
5. **Storage Management Center & Connectivity UX (`src/offline/storageInventory.js`, `StorageManagementModal.jsx`, `ConnectivityStatusBar.jsx`)**:
   - Exact managed byte counts + `navigator.storage.estimate()`, selective cache/analytics cleanup, and non-disruptive online/offline/update indicator in `Header.jsx`.

## Known Limitations
- Full disconnected compilation of C99/C++17/Java requires prior runtime installation in Runtime Manager AND an active Service Worker in a production build/preview (`npm run preview`).
- Python (Pyodide) relies on browser HTTP cache after first load; `micropip` remains disabled for sandbox isolation.
- Supabase authentication and cloud sync remain network-dependent.
