# Browser-Native Local Execution Architecture (P07.6)

## 1. Overview

AlgoLens P07.6 replaces the discontinued remote compilation gateway with a **provider-independent, browser-native multi-language execution architecture**:

- **Educational JavaScript (`js-subset`)**: Built-in Web Worker AST interpreter with deterministic step tracing and time-travel debugging.
- **Python 3 (`python`)**: Lazy-loaded Pyodide `0.27.4` WebAssembly runtime inside a null-origin `<iframe sandbox="allow-scripts">` with network lockdown.
- **ISO C99 (`c`) & ISO C++17 (`cpp`)**: Lazy-installed shared `@yowasp/clang` (`22.0.0-git20695-13`) WebAssembly compiler running in `clangCompiler.worker.js`, paired with a restricted WASI preview1 host (`wasiHost.js`) in an independently terminable `wasmExecution.worker.js`.
- **Java 17 Compatible (`java`)**: Lazy-installed `@live-codes/java-wasm` (`0.1.0`, OpenJDK `javac` + TeaVM AOT to WasmGC) running inside an isolated `javaRuntime.worker.js`.

```text
User Code + Stdin (Device Only)
  │
  ▼
executionController.js (Stale-seq guard, cancellation, account-switch reset)
  ├── js-subset ──▶ localJsAdapter ──▶ codeStudioWorker (AST Interpreter)
  ├── python    ──▶ localPythonAdapter ──▶ null-origin Pyodide iframe
  ├── c / cpp   ──▶ localClangAdapter ──▶ clangCompiler.worker ──▶ wasmExecution.worker (wasiHost)
  └── java      ──▶ localJavaAdapter ──▶ javaRuntime.worker (OpenJDK javac + TeaVM WasmGC)
```

## 2. Unified Runtime Manager & Caching

- **`runtimeManifest.js`**: Pins exact versions, byte sizes, SHA-256 digests, required browser features, and honest limitations.
- **`runtimeCapabilities.js`**: Detects `WebAssembly`, `Worker`, `indexedDB`, `crypto.subtle`, and `WasmGC + wasm:js-string` builtins.
- **`runtimeIntegrity.js`**: Verifies byte length and SHA-256 hash using Web Crypto before caching or loading any binary.
- **`runtimeCache.js`**: Stores verified assets in IndexedDB (`algolens-runtime-cache`) under versioned keys (`<runtimeId>@<version>:<assetKey>`), completely isolated from user project storage (`localStorage`). Automatically purges corrupted entries and handles `QuotaExceededError`.
- **`runtimeManager.js`**: Manages deterministic states (`unavailable`, `not-installed`, `checking`, `downloading`, `verifying`, `initializing`, `ready`, `compiling`, `executing`, `cancelling`, `completed`, `failed`, `disposed`), deduplicates concurrent downloads, and supports cancellation.

## 3. Security Boundaries & Honest Limitations

- **Source & Stdin Privacy**: Source code and standard input never leave the user's device during compilation or execution.
- **Worker Fetch Lockdown & Blob URL Resolution**: Inside `clangCompiler.worker.js`, `wasmExecution.worker.js`, and `javaRuntime.worker.js`, `self.fetch` only serves SHA-256 verified assets from the in-memory map supplied by `RuntimeManager` (matching synthetic verified origins `https://algolens-verified.invalid/...` and supporting `string`, `URL`, and `Request` inputs), while `XMLHttpRequest` and `WebSocket` are disabled. For YoWASP Clang's `bundle.js`, `import.meta.url` is rewritten on the already SHA-256 verified buffer to the synthetic verified base before `Blob` module import so `new URL("./...", import.meta.url)` succeeds in browser workers instead of throwing `Invalid URL` against `blob:`.
- **WASI Import Allowlist**: `validateWasiModuleImports` inspects `WebAssembly.Module.imports(mod)` before instantiation and rejects any module importing unapproved namespaces or host functions.
- **No Host Filesystem**: `fd_prestat_get` returns `EBADF (8)`; no host directories or browser storage are exposed to compiled WASI programs.
- **Independent Termination**: Runaway compilation or infinite loops are terminated via `worker.terminate()`.
- **Known Limitations**:
  - C99 compiles with `-std=c99 -pedantic-errors -Wall -Wextra` (strict ISO C99; C11 extensions such as `_Static_assert` are rejected).
  - C++17 compiles with `-std=c++17 -fno-exceptions` (`wasi-libc`/`libc++` without C++ exception unwinding) and does not provide `bits/stdc++.h`.
  - Java uses TeaVM AOT WasmGC (requires Chrome 119+, Edge 119+, Firefox 120+, or Safari 18.2+); JNI and dynamic classloading are unsupported, and while `ArithmeticException` (division by zero) is caught, `NullPointerException` and `ArrayIndexOutOfBoundsException` trap at the WasmGC boundary rather than unwinding Java `try/catch`.
  - All compiled languages support single-file compilation of the active entry file only; header files (`.h`, `.hpp`, `.hh`, `.hxx`) are rejected as standalone execution entrypoints.
