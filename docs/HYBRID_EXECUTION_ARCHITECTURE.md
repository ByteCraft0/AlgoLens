# AlgoLens — Hybrid Multi-Language Execution Architecture (P07.4)

## 1. Selected Architecture (Option D — Hybrid Execution)

AlgoLens v5.0.0 implements **Option D — Hybrid Execution**, separating local browser-isolated runtimes from remote container-isolated compilation:

| Language | Execution Mode | Runtime / Provider | Time-Travel | Status |
| --- | --- | --- | --- | --- |
| **Educational JavaScript** (`js-subset`) | **Local** | Isolated Web Worker AST Interpreter (`src/codestudio/interpreter/`) | Yes | Implemented & Locally Verified |
| **Python** (`python`) | **Local** | Null-origin `<iframe sandbox="allow-scripts">` + Pyodide `v0.27.4` (`src/codestudio/pythonSandboxClient.js`) | No | Implemented & Locally Verified |
| **C99** (`c`) | **Remote** | Authenticated Supabase Edge Function Gateway → Judge0-compatible isolated container (`supabase/functions/execute-code/`) | No | Implemented; Pending Gate C Provider Configuration |
| **C++17** (`cpp`) | **Remote** | Authenticated Supabase Edge Function Gateway → Judge0-compatible isolated container | No | Implemented; Pending Gate C Provider Configuration |
| **Java 17** (`java`) | **Remote** | Authenticated Supabase Edge Function Gateway → OpenJDK 17 isolated container | No | Implemented; Pending Gate C Provider Configuration |

## 2. Subsystem Module Layout (`src/execution/`)

- `executionContract.js` — Versioned `1.0.0` request & result contract, filename validation (rejecting path traversal, directory separators, dotfiles), runtime config sanitization (rejecting arbitrary shell commands, compiler flags, paths, env vars), and normalized results (`'N/A'` for unavailable metrics).
- `executionLimits.js` — Centralized bounded resource limits (`MAX_SOURCE_LENGTH`, `MAX_INPUT_SIZE`, `MAX_OUTPUT_CHARS`, `MAX_TEST_CASES`, timeouts).
- `executionErrors.js` — Normalized error categories (`VALIDATION_ERROR`, `REMOTE_UNCONFIGURED`, `TIMEOUT`, `CANCELLED`, `COMPILE_ERROR`, `RUNTIME_ERROR`, `NETWORK_ERROR`, `RATE_LIMITED`, `QUOTA_EXCEEDED`, `GATEWAY_ERROR`).
- `languageCapabilities.js` — Dynamic runtime capability registry distinguishing editing availability from local/remote execution availability, plus Java class/filename mismatch diagnostics (`diagnoseJavaClassMismatch`).
- `executionRegistry.js` — Maps validated language IDs to adapters.
- `executionController.js` — Unified scheduler with duplicate-run prevention, stale-result protection (`activeSeq` / `activeSubmitSeq`), cancellation, and account-change reset (`resetOnAccountChange`).
- `submissionEngine.js` — Evaluates test suites with strict output normalization; never fabricates success when no test cases exist.
- `adapters/localJsAdapter.js` — Wraps `createCodeStudioWorkerClient`.
- `adapters/localPythonAdapter.js` — Wraps `createPythonSandboxClient`.
- `adapters/remoteCompilerAdapter.js` & `providers/remoteGatewayClient.js` — Authenticated client for the remote execution gateway.

## 3. Multi-File & Privacy Semantics

- **Multi-file editing**: Developer Studio supports multi-file local projects. Currently all five languages execute single-file entry programs (`entryFile`); the UI explicitly states single-file execution and never silently discards project files.
- **Privacy disclosure**: Before transmitting any C99, C++17, or Java 17 source/stdin to the remote gateway, Developer Studio presents a first-use Remote Compilation & Privacy Notice (`CodeStudioPage.jsx`), transmitting only `entryFile` and `stdin`.
