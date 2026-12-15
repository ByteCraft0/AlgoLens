# AlgoLens — Python Browser Runtime Guide (P07.4)

## 1. Runtime & Versioning

- **Runtime**: Pyodide `v0.27.4` (CPython 3.12 WebAssembly), loaded lazily from `https://cdn.jsdelivr.net/pyodide/v0.27.4/full/`.
- **Bundle Impact**: `0 KiB` in the initial JavaScript bundle and `0 KiB` during Developer Studio opening or editing. Pyodide assets are downloaded only when the user explicitly runs or submits Python code.

## 2. Lifecycle & Performance Separation

- **Cold Initialization**: Measured separately via `initDurationMs` (`INIT_TIMEOUT_MS = 45000 ms`).
- **Warm Execution**: Measured separately via `executionDurationMs` (`EXEC_TIMEOUT_MS = 5000 ms`) inside `_algolens_exec`, excluding Pyodide download/boot time.
- **Clean Repeated Runs**: `_algolens_ns.clear()` resets the Python global namespace before each execution, and `resetEnvironment()` destroys and recreates the sandbox iframe on demand or on account change.

## 3. Supported Capabilities & Limits

- Standard output (`stdout`), standard error (`stderr`), and line-buffered `input()` from the Studio Input panel.
- SyntaxError and runtime exception tracebacks (bounded to 6 frames).
- Limits: `MAX_SOURCE_LENGTH = 12,000` chars, `MAX_INPUT_SIZE = 2,000` chars, `MAX_OUTPUT_CHARS = 16,384` chars, `MAX_OUTPUT_LINES = 200`, `MAX_RECURSION_DEPTH = 64`.
- Arbitrary package installation (`micropip`, `loadPackage`) and external network calls are disabled.
