# AlgoLens P08 Runtime Security Architecture

## Current P08.21 availability policy (2026-12-13)

Controlled localhost development retains five execution languages. Public production builds permit the supported JavaScript subset, C99, C++17 and Python execution paths, with Java execution restricted by the production capability gate. Java educational source, editing and standalone libraries remain available. The gate is tested at the adapter level; deployed enforcement remains pending.

Java WasmGC object-heap memory has no enforceable hard browser byte ceiling; the 64 MiB linear-memory maximum does not cap that heap. Worker disposal, CSP, import restrictions and deadlines are mitigations, not a guarantee against browser resource exhaustion. Compiler host memory and browser overhead are distinct from guest linear-memory limits.

P08.21 implements separate CSP rules for sandbox .html and extensionless paths. Actual Cloudflare Pages header replacement/merging and runtime behaviour must be verified on the deployed host. Previous P08.19 Chrome/Edge live-CDN results (23/23 each) are historical pre-P08.21 evidence, not deployed acceptance. Local manual execution was generally owner-confirmed after P08.21.

---

## Historical snapshot (superseded where inconsistent)

The following original text is retained for traceability. The current section above controls release status.

# AlgoLens P08 Runtime Security Architecture

Updated for **P08.18**. Cross-reference: [P08_18_FINAL_TARGETED_SECURITY_CLOSURE_REPORT.md](file:///c:/Users/a2301/Desktop/AlgoLens/docs/P08_18_FINAL_TARGETED_SECURITY_CLOSURE_REPORT.md), [P08_17_PYTHON_RUNTIME_SECURITY.md](file:///c:/Users/a2301/Desktop/AlgoLens/docs/P08_17_PYTHON_RUNTIME_SECURITY.md), [P08_17_JAVA_RUNTIME_SECURITY.md](file:///c:/Users/a2301/Desktop/AlgoLens/docs/P08_17_JAVA_RUNTIME_SECURITY.md), and [RUNTIME_ISOLATION_SECURITY.md](file:///c:/Users/a2301/Desktop/AlgoLens/docs/RUNTIME_ISOLATION_SECURITY.md).

## Execution Availability Summary (All 5 Languages Enabled & Verified)

1. **JavaScript (`js-ast`, Enabled):** Custom tokenizer/parser/AST interpreter (`src/codestudio/interpreter/`) inside `codeStudioWorker.js`. Zero `eval`/`Function`; bounded instructions (5,000), recursion (48), array size (256), string size (1,024), output lines (200), wall-clock timeout (3,000 ms).
2. **C99 & C++17 (`clang-wasi`, Enabled):** `@yowasp/clang@22.0.0-git20695-13` lazily fetched from pinned `cdnBase` (or `VITE_RUNTIME_ASSETS_BASE_URL`), `redirect: 'error'`, size-bounded streaming, SHA-256 verified before IndexedDB caching and before worker use. `bundle.js` transformed via `transformVerifiedYoWaspBundle` (6 `import.meta.url` sites -> `https://algolens-verified.invalid/clang-wasi/bundle.js`, pinned SHA-256 `2dea9e6233726c5f2cb62f95c3f0846183f15b79c7ed3deb4cf3a848112e99e9`). Interactive C99 compiles with `-std=c99 -pedantic -Wall -Wextra` so conventional `int main()` compiles cleanly while warnings are surfaced separately from errors. Compiled `program.wasm` validated for allowlisted `wasi_snapshot_preview1` imports only and `<= 64 MiB` (`67,108,864` bytes) aggregate linear memory (`-Wl,--max-memory=67108864`).
3. **Python 3.12 (`python-pyodide`, Enabled):** `pyodide@0.27.4` core 4-asset manifest (`13,824,751` bytes) SHA-256 verified before IndexedDB caching and before transfer into an opaque-origin `sandbox="allow-scripts"` isolated document (`/sandboxes/python-sandbox.html`, `connect-src 'none'`, zero `'unsafe-inline'` or `'unsafe-eval'`) + disposable Blob Worker. Enforces `WebAssembly.Memory({ initial: 320, maximum: 2048 })` (128 MiB linear-memory ceiling), `jsglobals: Object.freeze(Object.create(null))`, disabled `loadPackage`/`micropip`, 5,000 ms timeout, and bounded source/input/output/project sizes.
4. **Java 17 compatible (`java-teavm`, Enabled inside Opaque-Origin Sandbox):** `@live-codes/java-wasm@0.1.0` 5-asset manifest (`8,106,424` bytes) SHA-256 verified before IndexedDB caching. `compiler.wasm-runtime.js` is transformed and verified in the secure parent context via `transformVerifiedTeaVMRuntime` against pinned `transformedSha256` (`69b7d52c5949a6cd7f77536c9f88023c561a902d613a5dba7a7a8692801464df`) before transfer into the opaque-origin `sandbox="allow-scripts"` isolated document (`/sandboxes/java-sandbox.html`, `connect-src 'none'`, `'unsafe-eval'` isolated solely to this sandbox document) + disposable classic Blob Worker (`javaSandboxHost.js`). Rejects `org.teavm.jso` in Java source (defense in depth), compiles generated WasmGC modules with `{ builtins: ['js-string'] }`, validates `JAVA_ALLOWED_IMPORTS`, replaces `createFunction1` with `createSafeTeaVMFunction1`, and bounds `env.memory` at 64 MiB. WasmGC object-heap memory has no hard browser byte ceiling (documented limitation mitigated by opaque-origin sandbox disposal and 5,000 ms timeout).
