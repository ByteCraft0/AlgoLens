# AlgoLens Native Multilingual Source Architecture (Phase 02.2.1 — v1.2.1)

## 1. Architectural Motivation

Prior to Phase 02.2.1, only the 59 canonical C99 implementations lived as standalone files under `implementations/c/`, while C++, JavaScript, Python, and Java implementations were embedded inside `*Adapter.js` files as multiline template strings (`CPP_SOURCE`, `JS_SOURCE`, `PYTHON_SOURCE`, `JAVA_SOURCE`). That layout made independent compilation, static analysis, and direct Node.js/Python/JDK execution of non-C implementations cumbersome.

Phase 02.2.1 separates **native algorithm implementations** from **visualization execution adapters**:
- All **295** algorithm implementations (`59` algorithms × `5` languages) live as standalone, independently executable/compilable source files under `implementations/`.
- Visualization adapters (`src/algorithms/*Adapter.js`) import those native files via Vite `?raw` imports without duplicating source strings inside JavaScript code.
- **Important Execution Model Boundary:** The displayed native source files (`implementations/{c,cpp,python,java,javascript}/`) are **not** executed natively inside the browser. Browser visualization continues to run via deterministic JavaScript execution adapters (`VisualizationEngine.js` + `*Adapter.js`), which preserve immutable execution frames, reversible playback, and algorithm-specific operation metrics.

---

## 2. Directory Structure

```
AlgoLens/
├── implementations/
│   ├── README.md                 # Multilingual inventory & verification guide
│   ├── c/                        # 59 canonical C99 implementations (byte-for-byte preserved)
│   ├── cpp/                      # 59 standalone C++17 implementations
│   ├── python/                   # 59 standalone Python 3 implementations
│   ├── java/                     # 59 standalone Java 17 implementations (<ClassName>.java)
│   └── javascript/               # 59 standalone Node.js ESM implementations (export function)
├── src/
│   ├── algorithms/
│   │   ├── sourceRegistry.js     # Unified 295-entry source registry & async loader
│   │   ├── registry.js           # Central algorithm & source registry re-exports
│   │   ├── sorting/              # 25 sorting adapters (?raw native imports)
│   │   ├── searching/            # 20 searching adapters (?raw native imports)
│   │   └── twoPointers/          # 14 two-pointer adapters (?raw native imports)
│   └── components/workspace/
│       └── SourceCodePanel.jsx   # Monaco viewer with metadata, download, race guard, error state
└── scripts/
    └── verify-algorithms.mjs     # Cross-language verification reading native files directly
```

---

## 3. Unified Source Registry (`src/algorithms/sourceRegistry.js`)

`src/algorithms/sourceRegistry.js` (re-exported via `src/algorithms/registry.js`) registers all **59 algorithms × 5 languages = 295 entries** without eagerly importing all 295 source files into the main bundle:
- `algorithmId` (e.g., `'bubble-sort'`, `'tim-sort'`, `'pair-with-target-sum'`)
- `category` (`'sorting' | 'searching' | 'two-pointers'`)
- `language` (`'c' | 'cpp' | 'javascript' | 'python' | 'java'`)
- `filename` (e.g., `bubble_sort.c`, `EducationalTimSort.java`, `IndexedSequentialSearch.java`)
- `relativePath` (e.g., `implementations/java/EducationalTimSort.java`)
- `languageMeta` (`name`, `monacoLang`, `extension`, `directory`, `standard`)
- `lineMappingInfo` (`mode: 'frame-metadata-codeLines'`, `fallbackKey: 'codeLine'`)
- `status` (`'available'`)
- `loadSource()` — dynamically resolves the adapter chunk via `loadAdapterById(algorithmId)` so lazy-loaded workspaces load one chunk per algorithm with zero duplicate source chunks and full offline support.

`loadNativeSource(algorithmId, language, options)` throws explicit errors on unknown algorithms, unsupported languages, or empty sources rather than silently falling back to unrelated code.

---

## 4. Source-Code Viewer Lifecycle (`SourceCodePanel.jsx`)

1. `AlgorithmWorkspace.jsx` passes `algorithmId={adapter.id}`, `codeMap={adapter.code}`, and frame `activeLine`.
2. `SourceCodePanel.jsx` looks up `getSourceEntry(algorithmId, selectedLanguage)` and displays an unobtrusive metadata strip:
   - Language label (`C`, `C++`, `JavaScript`, `Python`, `Java`)
   - Actual native filename (`BubbleSort.java`, `bubble_sort.c`, etc.)
   - Relative repository path (`implementations/java/BubbleSort.java`)
3. Language switching during playback updates Monaco syntax highlighting, active execution line (`deltaDecorations`), filename, path, and the **Download** button (`Blob` download using the exact native filename).
4. Asynchronous loads (when a custom `sourceLoader` is used or `codeMap` lacks a language) use a monotonic `requestSeqRef` + `requestKey` guard so stale responses never overwrite a newer language selection. Failures render an explicit `source-load-error` alert and disable Copy/Download.

---

## 5. Source-Line Mapping Conventions

- Every adapter emits `frame.metadata.codeLines = { c, cpp, javascript, python, java }` (1-indexed line numbers matching the corresponding file under `implementations/`) alongside `frame.codeLine`.
- Mappings must target the actual semantic operation line (comparison, swap, write, recursive call, pointer update, return), never out-of-bounds lines or empty lines.
- `src/tests/nativeSourceArchitecture.test.js` automatically verifies all 59 algorithms × 5 languages for bounds (`1 <= ln <= lineCount`), non-blank targets, and representative semantic accuracy across Sorting, Searching, and Two Pointers.

---

## 6. Supported Language Standards & Native Verification Workflow

| Language | Standard / Flags | Execution Harness |
|---|---|---|
| C | `gcc -std=c99 -Wall -Wextra -Werror -pedantic` (`-lm` where needed) | Standalone + multi-case C harnesses |
| C++ | `g++ -std=c++17 -Wall -Wextra -Werror -pedantic` | Multi-case C++17 assertion harnesses |
| Python | Python 3 (`python -B`, stdlib only) | Dynamic `importlib.util` file import + oracle assertions |
| JavaScript | Node.js ESM (`import()`) | Direct ESM import + oracle assertions |
| Java | Java 17 (`javac -d out implementations/java/*.java`) | Class-to-filename check + `javac` compile when JDK is present |

Run `node scripts/verify-algorithms.mjs` to execute the full native verification suite directly against `implementations/`.

---

## 7. Future Integration & WebAssembly Considerations

- **Adding New Algorithms (Phase 02.3+):**
  1. Create all 5 native files under `implementations/{c,cpp,python,java,javascript}/` following the standards above.
  2. Register the algorithm tuple `[id, category, snakeName, javaClassName]` in `src/algorithms/sourceRegistry.js`.
  3. Import the 5 files via `?raw` inside the visualization adapter and map `metadata.codeLines` to exact lines in each native file.
  4. Add multi-language verification harnesses in `scripts/verify-algorithms.mjs` and run `npm test` + `node scripts/verify-algorithms.mjs`.
- **Phase 02.2.2 (Completed — v1.2.2):** Standalone native algorithm libraries (`libraries/{c,cpp,python,java,javascript}/`), cross-language contracts (`libraries/contracts/`), independent tests, examples, and benchmarks—reusing `implementations/` directly while leaving the browser JS visualization engine independent. See [NATIVE_LIBRARY_ARCHITECTURE.md](NATIVE_LIBRARY_ARCHITECTURE.md).
- **Phase 02.W (Planned):** Limited instrumented C-to-WebAssembly execution pilot—kept cleanly decoupled so canonical C99 files and standalone libraries remain untouched and portable.
