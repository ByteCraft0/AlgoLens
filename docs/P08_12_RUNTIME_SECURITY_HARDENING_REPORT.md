# P08.12 — Compiler Isolation & Runtime Security Hardening

**Status: INCOMPLETE — release blocked.** The corrections below reduce several concrete risks, but required integrity, memory-isolation, and real-browser checks remain unverified. P08.12 must not be treated as complete.

## Initial findings and severity

| Severity | Finding | Root cause / impact | Status |
| --- | --- | --- | --- |
| High | Pyodide assets were loaded dynamically from a pinned CDN URL without SHA-256 verification. | The Python iframe used `importScripts()` and `loadPyodide()` directly; this bypasses the compiler `RuntimeManager` manifest and verified IndexedDB cache. A pinned version URL is not a byte-integrity check. | Open release blocker |
| High | No hard memory cap covered every runtime. | C/C++ used a restricted WASI host but did not set a linker maximum. Java and Python WebAssembly heaps have no enforceable application-level ceiling in the current adapters. A worker timeout cannot prevent an earlier browser-process memory failure. | C/C++ limit added; Java/Python open blocker |
| High | Existing documentation overstated worker and API-override isolation. | Workers execute at the application origin and share its origin privileges. API replacement is defense in depth, not a browser security boundary. Static hosting does not set response headers for process-level cross-origin isolation. | Corrected in this report; platform limitation remains |
| Medium | Project limits applied per file; compiler workers accepted weakly checked payloads; diagnostics could grow without a cap. | The controller checked individual text and workers trusted the parent message contract. | Corrected |
| Medium | Starting another run through the same adapter did not cancel the active worker. | Controller cancellation only ran when the next adapter differed; async asset loading also allowed a cancelled call to start a worker later. | Corrected and regression-tested |
| Medium | Runtime fetches followed redirects and could buffer beyond the manifest size before rejecting the digest. | The download helper did not constrain redirect behavior or enforce the expected byte ceiling while streaming. | Corrected |
| Medium | YoWASP code changed after verification without recording the transformed bytes’ digest. | The bundle rewrite replaced `import.meta.url` after original-byte verification, with no explicit reproducibility or transformed-hash check. | Corrected |

## Runtime security boundaries

| Language | Actual boundary | Capabilities and limitations |
| --- | --- | --- |
| JavaScript subset | A dedicated same-origin Web Worker runs AlgoLens’s custom tokenizer/parser/interpreter. | This is not general JavaScript evaluation. The interpreter grammar excludes DOM, browser storage, network, and dynamic-code APIs. Worker messages now require bounded strings and a valid job ID; the client accepts only matching `result`/`error` messages. Worker separation alone is not a security sandbox. |
| Python | A hidden `<iframe sandbox="allow-scripts">` has an opaque origin and creates a worker inside it. | The iframe cannot read the application DOM, cookies, or origin storage. Its CSP limits script and connection sources to the pinned Pyodide CDN; the worker replaces fetch/XHR/WebSocket/EventSource and disables dynamic package loading after startup. Those replacements are not a security boundary. Pyodide’s core assets and CDN responses are not SHA-256 verified; execution remains blocked from a release-completion claim until this is addressed. |
| C99 | Verified YoWASP Clang assets execute in an application-origin compiler worker; compiled code runs as WASM in a separate worker with the restricted WASI preview1 imports. | The WASI host exposes bounded stdin/stdout/stderr, clock, random, and process exit. It does not grant host filesystem, browser storage, DOM, or network imports. C code is not JavaScript. The linker now requests a 64 MiB WASM maximum; this has not been confirmed by a real browser compiler run in this environment. |
| C++17 supported subset | Same compiler and WASI execution boundary as C99. | `-fno-exceptions` and the manifest’s documented WASI/libc++ subset still apply. The linker memory maximum has the same verification limitation as C. |
| Java 17-compatible subset | Verified TeaVM/OpenJDK assets and user compilation/execution run in a dedicated, disposable same-origin worker. | The worker is terminated externally for cancellation/timeout. The Java path does not apply the C/C++ WASI import allowlist to TeaVM’s generated WasmGC module, and its memory use is not hard-capped. Browser API access is therefore described only as the TeaVM supported subset, not as a complete sandbox guarantee. |

All five languages execute locally; no execution gateway, paid compiler API, production Supabase change, or credential was used. Same-origin worker code remains trusted application code and must not be treated as an origin boundary.

## Implemented corrections

- Added per-file, aggregate project, UTF-8 stdin, test-input, output, and diagnostic bounds in the execution contract and runtime workers.
- Validated filenames, project shape, request identifiers, output settings, and Java/WASI worker payloads at the worker boundary.
- Restricted the active execution scheduler to one job and made superseded compiler calls stop after asynchronous asset loading.
- Rejected unapproved runtime asset origins, non-HTTPS remote asset URLs, redirects, and downloads exceeding pinned byte sizes before cache or execution. A configured self-hosted origin remains possible through the build-time runtime-assets base.
- Kept integrity validation on the original YoWASP bundle, then performed the deterministic URL rewrite and computed a SHA-256 digest of the transformed executable bytes.
- Applied a 64 MiB maximum-memory linker argument and a 16 MiB compiled-WASM output limit for C/C++.
- Capped Java diagnostics and Python result text at the parent boundary.
- Excluded generated `public/wasm/**/*.js` glue from source linting; generated, integrity-checked build artifacts are not application source.

## Files changed for P08.12

- `eslint.config.js`
- `src/codestudio/codeStudioWorker.js`
- `src/codestudio/codeStudioWorkerClient.js`
- `src/codestudio/pythonSandboxClient.js`
- `src/execution/adapters/localClangAdapter.js`
- `src/execution/adapters/localJavaAdapter.js`
- `src/execution/executionContract.js`
- `src/execution/executionController.js`
- `src/execution/executionLimits.js`
- `src/execution/runtimes/runtimeManager.js`
- `src/execution/runtimes/yowaspBundleTransform.js` (new)
- `src/execution/sandbox/wasiHost.js`
- `src/execution/workers/clangCompiler.worker.js`
- `src/execution/workers/javaRuntime.worker.js`
- `src/execution/workers/wasmExecution.worker.js`
- `src/tests/p0812RuntimeSecurity.test.js` (new)

Existing uncommitted P07/P08 changes were preserved. A durable external snapshot is [AlgoLens-P08.12-final-review.zip](</C:/Users/a2301/.codex/visualizations/2026/12/12/01a26b1e-ed16-7a21-947e-0e3ba7377661/AlgoLens-P08.12-final-review.zip>); it excludes regenerable `node_modules` and `dist` and includes the working tree and `.git` metadata. The pre-edit archive was created in a shell-scoped temporary directory that did not persist across calls, so a retained pre-edit recovery point could not be verified. This backup requirement remains unmet.

## Verification results

| Check | Result | Evidence / limit |
| --- | --- | --- |
| Focused runtime/security tests | PASS — 29 tests in the first focused run; 42 in the expanded runtime set. | Vitest/jsdom and mocked workers/fetch. Not browser isolation evidence. |
| Full Vitest suite | PASS — 1,087 tests across 80 files in the final completed run. | Vitest/jsdom. The final focused worker/security regressions also passed. |
| ESLint | PASS after generated Emscripten glue exclusion. | `npm run lint`, zero warnings/errors. |
| Production build | PASS. | `npm run build`; 3,621 modules transformed. |
| Bundle budgets | Core JS and deferred JS budgets passed; CSS raw-size target exceeded. | `npm run check:budgets` returned 0; main CSS was 127.93 KiB raw against 85 KiB target (21.09 KiB gzip). |
| Strict WASM | PASS. | 10-pilot parity, 34 cases, ABI `0x10500`. |
| Canonical algorithm integrity | PASS for the canonical SHA-256/LF checks. | `npm run verify:native` printed all 184 canonical C files as `LF-OK` before native compilation began. |
| Native verification | BLOCKED. | GCC was detected at `C:\MinGW\bin\gcc.exe`, but Windows refused to launch it with “Illegal System DLL Relocation.” Native compile checks did not complete. |
| Full npm audit | BLOCKED. | npm registry advisory endpoint failed DNS resolution (`ENOTFOUND registry.npmjs.org`). |
| Production npm audit | BLOCKED. | Same registry DNS/network restriction. |
| Performance audit | BLOCKED. | `npm run audit:perf` timed out connecting to Chrome CDP. |
| Real-browser runtime/security checks | NOT RUN. | The browser-control service returned `target closed while handling command` for a local tab. The only existing external browser window was on a personal LinkedIn page and was left untouched. No real-browser evidence is claimed. |

The full Vitest result is valid for the suite revision at that run. The later additions (approved-origin regression and worker-message regression) passed in focused tests, but the complete suite was not rerun after those additions.

## Remaining limitations and release blockers

1. **Pyodide integrity:** Pinning `0.27.4` and applying a CDN-scoped CSP do not verify each dynamically loaded asset. Add a verified asset-loading path for the full Pyodide core (including loader, JS/WASM, standard-library and lock files) or disable Python execution until integrity can be checked before use.
2. **Memory ceilings:** Java and Pyodide memory are not hard-bounded. The post-execution WASM memory observation is not a ceiling. C/C++ use a linker maximum, but confirmation with the pinned browser toolchain is still required.
3. **Java host import surface:** TeaVM-generated WasmGC imports are not independently validated against an explicit host import allowlist. Review the pinned TeaVM wrapper’s exposed imports and fail closed if user code can reach privileged browser capabilities.
4. **Real-browser evidence:** Verify same-origin storage separation, CSP/network enforcement, cancellation through init/compile/run, runaway termination, cache corruption handling, route/logout cleanup, and repeated runs in a clean browser profile. Include browser name/version and observed results.
5. **Static-hosting boundary:** GitHub Pages-style static hosting cannot set COOP/COEP response headers here. The iframe’s opaque origin is the meaningful Python boundary; the same-origin compiler/runtime workers do not gain process isolation from their worker status.

## Manual acceptance checklist

- [ ] In a clean browser, run harmless C99/C++17/Java/Python/JS fixtures and confirm stdin, multi-file behavior where supported, and Test Case Manager results.
- [ ] Confirm the Python frame has `sandbox="allow-scripts"`, opaque origin, and the expected CSP; verify attempted reads of app storage and network requests fail.
- [ ] Tamper with one cached C/C++/Java asset and verify it is deleted/rejected before execution; test redirected and wrong-origin downloads.
- [ ] Cancel each runtime during initialization, compilation, and execution; navigate away and log out while jobs run; verify workers/iframes are disposed and no stale output appears.
- [ ] Run infinite-loop and excessive-output fixtures; verify wall-clock termination and output truncation without freezing the app.
- [ ] Confirm Java and Python memory policy before release; verify C/C++ linker maximum with the pinned browser compiler.
- [ ] Complete npm audits and performance audit in an environment with registry access and Chrome CDP; rerun native verification with a working supported GCC.
- [ ] Confirm the 184 canonical algorithms, 920 educational implementations, 920 public APIs, five native libraries, ten WASM pilots, and existing labs/workspaces remain unchanged.

## Final repository status

- Branch: `feature/production-final-p06-p10`
- HEAD remains: `893a068575e9cf0c11f993006a0b17c8824c9900`
- No commit, push, merge, tag, release, or deployment performed.
- Existing P07/P08 uncommitted changes remain present; P08.12 edits are also uncommitted.
- The retained external snapshot is post-edit; the requested retained pre-edit backup could not be verified.
- P08.12 is **not complete** and remains blocked on the release items above.
