# AlgoLens Architecture Boundaries (`P02.1`)

AlgoLens enforces unidirectional module boundaries to prevent circular imports, keep the initial application shell small, and isolate heavy curriculum/editor/auth subsystems.

```
App Shell (src/App.jsx, src/components/layout/AppShell.jsx)
 ├── Lightweight Curriculum Summary (src/data/curriculumSummary.js)  <-- no heavy catalogues
 ├── Engine Constants (src/engine/constants.js)                     <-- no runtime engine
 ├── Auth Provider (src/auth/AuthProvider.jsx)                      <-- lazy authClient/supabase
 └── Lazy Route Pages (React.lazy)
      ├── Workspaces (src/components/workspace/, src/pages/*WorkspacePage.jsx)
      │    ├── Algorithm Adapters & Loaders (src/algorithms/*/lazy*Loader.js)
      │    ├── Visualization Engine (src/engine/VisualizationEngine.js)
      │    ├── Web Worker Execution (src/engine/worker/)
      │    └── Source Viewer (src/components/workspace/SourceCodePanel.jsx -> lazy Monaco)
      ├── Laboratories (src/pages/*ComparisonPage.jsx, *LaboratoryPage.jsx)
      └── Profile / Saved / Progress (lazy-loads src/data/curriculumMeta.js)

Independent Core Data & Persistence
 ├── Storage Service (src/services/storageService.js)               <-- versioned + ::acct scope
 └── Cloud Sync Service (src/services/cloudSyncService.js)          <-- dynamically imported when signed in

Strictly Offline / Non-Bundled Native Trees
 ├── Educational Sources (implementations/{c,cpp,javascript,python,java}/)  <-- ?raw on demand
 └── Standalone Libraries (libraries/{c,cpp,javascript,python,java,wasm}/)  <-- zero UI/React deps
```

## Key Boundary Rules

1. **No heavy catalogue imports in root shell:** Landing, roadmap, about, laboratories, overview, profile, and saved-algorithms views read counts/category cards from `src/data/curriculumSummary.js` rather than importing `src/data/curriculumMeta.js` (which aggregates all 10 category indexes).
2. **Constants separated from engine runtime:** UI controls (`PlaybackControls.jsx`, `SettingsModal.jsx`) import `PlaybackSpeed` and `ALLOWED_SPEEDS` from `src/engine/constants.js`; `VisualizationEngine.js` re-exports them for backwards compatibility.
3. **Exact asset globs over wildcards:** Category source loaders (e.g., `src/algorithms/dataStructures/adapter.js`, `trees/adapter.js`) must enumerate exact category file globs so Vite never bundles all 184 curriculum files into a single category chunk.
4. **Deferred heavy dependencies:** `@supabase/supabase-js` loads lazily only when configured; `@monaco-editor/react` + `monaco-editor` load lazily only when `SourceCodePanel` initializes interactive Monaco (never on landing or inline workspace preview); `executionWorker.js` loads only for qualifying heavy comparison workloads.
5. **Account-scoped persistence isolation:** Guest storage keys (`algolens_*_v1`) remain strictly isolated from signed-in account storage (`*::acct:<userId>`), cleared on sign-out and bounded in memory via `storageReadCache` (`32`) and `recentActivityEventKeys` (`64`).
