# AlgoLens P07.1 — Developer Studio Architecture

**Version:** 5.0.0
**Route:** `/code-studio`
**Component Entry:** [CodeStudioPage.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/pages/CodeStudioPage.jsx)

---

## 1. Overview

Developer Studio upgrades the P07 Code Studio into a VS Code-inspired multi-file IDE integrated with AlgoLens' 184 canonical algorithms (920 educational implementations across C, C++, JavaScript, Python, and Java), 12 executable JavaScript examples with automated test suites, and Practice Arena starter/debugging challenges.

## 2. Layout & UI Modules

- **Top Command Toolbar** (`CodeStudioPage.jsx`): Compact single-row toolbar with Explorer toggle, language mode selector, Save (`Ctrl/Cmd+S`), Compare with Reference (`DiffEditor`), Restore Original (with confirmation), Debug Inspector toggle, **Focus Mode** (`Escape` to exit), Settings popover (font size, `algolens-dark`/`algolens-light` theme, minimap, word wrap, Mascot Animations On/Off), Run & Trace (`Ctrl/Cmd+Enter`), Submit, and Stop.
- **Auto-Collapsed App Sidebar & Focus Mode** (`AppShell.jsx`, `Sidebar.jsx`): Entering `/code-studio` automatically collapses the main AlgoLens sidebar to a 56px icon rail without overwriting the user's persisted sidebar preference; leaving `/code-studio` restores the previous state. Focus Mode temporarily hides the app sidebar, explorer, and inspector, giving Monaco Editor maximum viewport width.
- **Left Collapsible Explorer** ([FileExplorerSidebar.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/components/codestudio/FileExplorerSidebar.jsx)):
  - **Files**: Multi-file project selector, create/rename/delete project, JSON import/export, create/rename/duplicate/delete/download individual files, unsaved-change dot indicators.
  - **920 Algos**: Searchable selector across all 184 curriculum algorithms × 5 languages + 12 executable JS examples.
  - **Practice**: Lazy-loaded starter & debugging challenges from Practice Arena.
- **Center Editor** (`CodeStudioPage.jsx`):
  - Multi-tab bar with dirty indicators and close buttons.
  - Lazy-loaded `@monaco-editor/react` (`Editor` and `DiffEditor`) backed by local `monaco-editor` (zero CDN).
  - Language-aware completions and real-time AST marker sync via [languageSupport.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/languageSupport.js).
- **Right Collapsible Debug Inspector** ([StudioDebugInspector.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/components/codestudio/StudioDebugInspector.jsx)): Breakpoint manager, active execution event, and array state visualizer.
- **Bottom Resizable & Collapsible Panel** ([StudioBottomPanel.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/components/codestudio/StudioBottomPanel.jsx)): Persistent time-travel transport bar (`Jump to Start`, `Step Backward`, `Play`/`Pause`, `Step Forward`, `Jump to End`, `Continue`, `Step Over`, `Step Out`, timeline scrubber) + `Output`, `Input`, `Problems`, `Variables`, `Call Stack`, `Timeline`, and `Tests` tabs.
- **Bottom Status Bar**: Active language & execution availability, cursor `Ln`/`Col`, indentation, local autosave status, and WebByte mascot state.

## 3. Persistence & Draft Migration

Managed by [projectStorage.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/projectStorage.js):

- **Account-scoped local-only storage**: Uses `getAccountScopedStorageKey('algolens_p07_projects_v2')` and `algolens_p07_studio_prefs_v1`.
- **Bounded limits**: Max 15 projects, max 20 files per project, max 12,000 characters per file, max 2,000 characters for `INPUT`.
- **Safe legacy draft migration**: On first load of v2 storage, existing `algolens_p07_code_drafts_v1` drafts are migrated into personal single-file projects (`migratedFromDraft: true`) without deleting or corrupting legacy records.
- **Canonical source preservation**: Importing any of the 920 curriculum implementations copies the source into the user's personal project with `reference.originalSource` metadata for Diff comparison and Restore Original; canonical files under `implementations/` are never modified.

## 4. Execution & Security Boundaries

- **Executable subset**: Only `js-subset` executes in the browser via the existing isolated AST interpreter ([interpreter.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/interpreter/interpreter.js)) and external Web Worker ([codeStudioWorkerClient.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/codeStudioWorkerClient.js)) with `worker.terminate()` wall-clock enforcement (3,000 ms) and 5,000-instruction / 48-recursion-depth caps.
- **Editing-only languages**: C, C++, Python, and Java provide syntax highlighting, keyword completions, and reference comparison without fabricating browser compilation or execution.
- **Submit evaluation**: Evaluates `js-subset` code against `EXAMPLE_TEST_SUITES` in [curriculumIntegration.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/curriculumIntegration.js) and reports per-case Pass/Fail results honestly.
