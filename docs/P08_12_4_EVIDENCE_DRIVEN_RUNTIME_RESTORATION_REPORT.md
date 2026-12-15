# AlgoLens P08.12.4 Evidence-Driven Runtime Restoration Report

**Version:** 5.0.0
**Branch:** `feature/production-final-p06-p10`
**Base HEAD:** `893a068575e9cf0c11f993006a0b17c8824c9900`
**Evidence Directory:** `C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455`
**External Pre-Edit Backup:** `C:\Users\a2301\DeveloperTools\AlgoLens-Backup-P08_12_4-20261213-0120` (2,355 files; excludes `node_modules`, `dist`, `.git`, `coverage`, `.vite`, `.turbo`, and `.env*` secrets)

---

## 1. Exact Upstream Evidence Inspected

All three locally extracted upstream distributions in `C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455` matched their collected npm registry SHA-512 integrity metadata in `integrity-verification.json`:

| Runtime | Package & Version | Registry SHA-512 Match | Scope Established |
| :--- | :--- | :--- | :--- |
| C / C++ | `@yowasp/clang@22.0.0-git20695-13` | Yes (`sha512-nNIUdoQKrttdSEvO7gpkgczB1fhRtiWEqxYNJHloD9EBf0HBu1bvcYnkTYTmUacXDItRGTFWnogWKnfSe+04Cg==`) | Archive consistency with registry metadata (not independent publisher authentication) |
| Python | `pyodide@0.27.4` | Yes (`sha512-2y3ySHCBmyzYDUlB939SaU3n7RxYQxwnGHgdakW/CPrNFX2L9fC+4nfJWQJH8a0ruQa8bBZSKCImMt/cq15RiQ==`) | Archive consistency with registry metadata (not independent publisher authentication) |
| Java | `@live-codes/java-wasm@0.1.0` | Yes (`sha512-9eTN3tTKz368xMgHSeT7PcaXxw8APmi3yLq2QYdAI8QDdc2dK0a8gkk9F6bMK7Cv+T/hNmJnrcp5Hi362/iPqw==`) | Archive consistency with registry metadata (not independent publisher authentication) |

---

## 2. Independently Reproduced Transformations (`@yowasp/clang@22.0.0-git20695-13`)

Direct inspection of `yowasp/package/gen/bundle.js` (253,926 bytes, SHA-256 `d0af4569bff0c5b50fa51916ebec3d8ec1f7e8721adadbcbb43207434e4305eb`) identified **exactly 6** occurrences of `\bimport\.meta\.url\b`:

1. Offset `21156`: `new URL("./llvm.core.wasm", import.meta.url)`
2. Offset `21262`: `new URL("./llvm.core2.wasm", import.meta.url)`
3. Offset `21368`: `new URL("./llvm.core3.wasm", import.meta.url)`
4. Offset `21474`: `new URL("./llvm.core4.wasm", import.meta.url)`
5. Offset `21612`: `new URL("./llvm-resources.tar", import.meta.url)`
6. Offset `43843`: ``new URL(`./${name}`, import.meta.url)``

Independent Node.js reproduction replacing `\bimport\.meta\.url\b` with `"https://algolens-verified.invalid/clang-wasi/bundle.js"` produced:
- **Replacement count:** 6
- **Transformed size:** 254,172 bytes
- **Transformed SHA-256:** `2dea9e6233726c5f2cb62f95c3f0846183f15b79c7ed3deb4cf3a848112e99e9`

The transformation modifies only those 6 `new URL(..., import.meta.url)` resource-resolution expressions so that `clangCompiler.worker.js`'s `installFetchLockdown` serves the pre-verified in-memory assets from `https://algolens-verified.invalid/clang-wasi/` without network access.

Running `node scripts/audit-yowasp-distribution.mjs --package-dir "C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455\yowasp\package"` exited with code `0`, `executableAssetSetVerified: true`, and `reviewRequired: false`.

---

## 3. Asset Manifest Corrections

In `src/execution/runtimes/runtimeManifest.js` (`RUNTIME_MANIFEST['clang-wasi']`):
- Pinned `transformedSha256: '2dea9e6233726c5f2cb62f95c3f0846183f15b79c7ed3deb4cf3a848112e99e9'` on `clang/bundle.js`.
- Enabled `executionEnabled: true` and `disabledReason: null` **only after** both actual compiler verification and isolated browser acceptance checks passed on Chrome and Edge.
- Retained `executionEnabled: false` for `python-pyodide` and `java-teavm`.

---

## 4. Per-Language Security Boundaries

### JavaScript (`js-ast`)
- **Status:** Enabled (`bundled: true`).
- **Boundary:** Educational JavaScript subset AST interpreter running inside an isolated Web Worker (`codeStudioWorker.js`) with step/output bounds and cancellation.

### C99 & C++17 (`clang-wasi`)
- **Status:** Restored & Enabled (`executionEnabled: true`).
- **Boundaries:**
  - Original-byte SHA-256 + byte-length verification (`verifyAssetIntegrity`) before caching or worker use.
  - Transformed `bundle.js` SHA-256 verification (`transformVerifiedYoWaspBundle`) against `2dea9e6233726c5f2cb62f95c3f0846183f15b79c7ed3deb4cf3a848112e99e9`.
  - Approved-origin, no-redirect (`redirect: 'error'`), size-bounded download enforcement in `runtimeManager.js`; worker `fetch` lockdown in `clangCompiler.worker.js` and blocked network APIs in `wasmExecution.worker.js`.
  - Strict WASI import allowlist (`validateWasiModuleImports` in `wasiHost.js`, allowing only 16 `wasi_snapshot_preview1` functions; rejects imported memories and non-WASI imports).
  - Pre-instantiation linear-memory validation (`validateWasiMemoryLimits`): requires declared maximum, rejects shared/memory64, enforces `<= 64 MiB` (`67,108,864` bytes / 1024 pages) aggregate linear memory for generated user programs, paired with `-Wl,--max-memory=67108864`.
  - **Memory distinction:** The 64 MiB ceiling bounds generated user-program WASI linear memory only; the Clang compiler worker and browser process remain separate resources without a hard JS/Wasm process memory ceiling.

### Python (`python-pyodide`, `pyodide@0.27.4`)
- **Status:** **Gated / Disabled** (`executionEnabled: false`).
- **Evidence inspected:** `pyodide-audit-report.txt` and `pyodide/package/`:
  - 7 core files (`pyodide.js`, `pyodide.mjs`, `pyodide.asm.js`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json`, `package.json`).
  - `pyodide-lock.json` declares 340 locked packages whose wheel files are not included in the npm package tarball.
  - `pyodide.mjs` (`loadPyodide`) transitively fetches `pyodide-lock.json`, `pyodide.asm.js`, `pyodide.asm.wasm`, and `python_stdlib.zip`.
- **Remaining technical limitations:**
  - `pythonSandboxClient.js` is intentionally a fail-closed gate (`buildSandboxSrcdoc()` renders an inert `default-src 'none'` placeholder); full pre-use SHA-256 verification of the core loader graph inside an opaque-origin `sandbox="allow-scripts"` iframe with CSP-enforced network lockdown (`connect-src 'none'` / `blob:`) and blocked `loadPackage`/`micropip` has not yet been implemented and browser-verified.
  - Execution timeouts (`5000 ms`) do not constitute a hard memory limit on the Python/WASM heap.

### Java (`java-teavm`, `@live-codes/java-wasm@0.1.0`)
- **Status:** **Gated / Disabled** (`executionEnabled: false`).
- **Evidence inspected:** `java-asset-hashes.csv` (all 12 package files fingerprinted; 5 manifest assets match) and `compiler.wasm-runtime.js` / `worker-java.js`:
  - `noAutoImports: true` skips dynamic `import(o)` from `teavm.imports` custom sections.
  - `installImports(importsObj)` runs after `ge()` populates built-in `teavm*` namespaces and `ve()` configures `env.memory` and `teavmMemory`.
  - `memory: { maxSize: 64 * 1024 * 1024 }` bounds `WebAssembly.Memory` (linear memory) only; WasmGC-managed object-heap memory has no hard application ceiling.
  - Worker cancellation terminates the fresh per-run worker (`activeWorker.terminate()`), and `javaRuntime.worker.js` uses no persistent IndexedDB filesystem.
- **Empirical compiler check & remaining technical limitations:**
  - Compiling a minimal `Main.java` (`Scanner` + `System.out.println`) with `compiler.wasm` produced a 389,232-byte `app.wasm` importing `env.memory`, `teavmMemory.{notifyHeapResized, heapOffset, maxSize}`, `teavm.{takeStackTrace, decorateException}`, `teavmDate.currentTimeMillis`, `teavmConsole.{readStdin, putcharStdout}`, and **14 `teavmJso.*` functions** (backed by `new Function(...)` in `compiler.wasm-runtime.js`).
  - `javaImportPolicy.js` strictly permits only `teavmConsole.{readStdin, putcharStdout, putcharStderr}` functions, and `javaRuntime.worker.js` calls `WebAssembly.compile(generatedWasm)` without `{ builtins: ['js-string'] }`. Broadly authorizing `teavmJso` (dynamic `Function` evaluation) is unsafe, and WasmGC object-heap memory remains unbounded.

---

## 5. Actual Runtime Acceptance Evidence

### Node.js Compiler & WASI Execution (`@yowasp/clang@22.0.0-git20695-13`)
- **C99 (`clang -std=c99 -pedantic-errors -Wall -Wextra -I. main.c -Wl,--max-memory=67108864 -o program.wasm`):**
  - Output: 19,241 bytes; 6 WASI imports (`fd_close`, `fd_fdstat_get`, `fd_read`, `fd_seek`, `fd_write`, `proc_exit`); `validateWasiModuleImports` = `true`; memory section: `minimumPages: 2, maximumPages: 1024, maximumBytes: 67108864` (64 MiB); `createRestrictedWasiHost` output: `"C:node-test\n"`, `exitCode: 0`.
- **C++17 (`clang++ -std=c++17 -fno-exceptions -Wall -Wextra -I. main.cpp -Wl,--max-memory=67108864 -o program.wasm`):**
  - Output: 595,782 bytes; 10 WASI imports (`environ_get`, `environ_sizes_get`, `fd_close`, `fd_fdstat_get`, `fd_prestat_get`, `fd_prestat_dir_name`, `fd_read`, `fd_seek`, `fd_write`, `proc_exit`); `validateWasiModuleImports` = `true`; memory section: `minimumPages: 2, maximumPages: 1024, maximumBytes: 67108864` (64 MiB); `createRestrictedWasiHost` output: `"CPP:node-test"`, `exitCode: 0`.

### Hardened Browser Acceptance Harness (`scripts/runtime-browser-acceptance.mjs` + `src/tests/browser/runtimeBrowserHarness.js`)
Improvements applied to resolve the previous Edge CDP evaluation stall:
- Bounded WebSocket connect timeout (`10,000 ms`) and per-CDP-command timeout (`15,000 ms`).
- Incremental polling of `window.__runtimeHarnessProgress` (short-lived `5,000 ms` `Runtime.evaluate` calls) with a `120,000 ms` overall deadline.
- Per-fixture deadlines (`60,000 ms` for `clang-wasi`, `15,000 ms` for `js-subset` / blocked probes).
- Local `--yowasp-dir` HTTP proxy option serving `yowasp/package/gen/*` on the same `127.0.0.1` origin via `VITE_RUNTIME_ASSETS_BASE_URL` for offline-deterministic acceptance testing.
- Reliable Windows process-tree termination (`taskkill /PID ... /T /F` fallback) and retryable temporary-profile cleanup.

**Observed Browser Results (Isolated Temporary Profiles):**
- **Chrome (`Chrome/158.0.8127.109`):**
  - `js-subset` execution & multi-file/stdin fixture (`JS:browser-acceptance`): **passed**
  - `c` execution & multi-file/stdin fixture (`C:browser-acceptance\n`): **passed**
  - `cpp` execution & multi-file/stdin fixture (`CPP:browser-acceptance`): **passed**
  - Synthetic asset integrity, mismatch rejection, corrupt IndexedDB cache rejection & deletion, repeated JS execution, indirect execution gate, disposed controller cleanup: **passed**
  - `python` & `java` production safety gates: **blocked** (as designed; overall status `blocked`, exit code `2` until Python/Java are restored)
- **Edge (`Edg/159.0.4402.55`):**
  - Identical pass/blocked results across all 17 checks, with no CDP evaluation stall.

---

## 6. Production Capability Status

| Language | Runtime ID | Production Status | Notes |
| :--- | :--- | :--- | :--- |
| JavaScript (Subset) | `js-ast` | **Enabled** | Bundled AST interpreter in isolated Web Worker |
| C (ISO C99) | `clang-wasi` | **Enabled** | Verified `@yowasp/clang@22.0.0-git20695-13`, WASI host, 64 MiB linear memory cap |
| C++ (ISO C++17) | `clang-wasi` | **Enabled** | Verified `@yowasp/clang@22.0.0-git20695-13`, `-fno-exceptions`, 64 MiB linear memory cap |
| Python 3.12 | `python-pyodide` | **Disabled (Gated)** | Requires opaque-origin CSP iframe loader with pre-use SHA-256 verification |
| Java 17 | `java-teavm` | **Disabled (Gated)** | Requires safe resolution of `teavmJso` / host imports and WasmGC heap considerations |

---

## 7. Owner-Run Commands

To re-run the isolated local browser acceptance harness against the local YoWASP distribution:

```powershell
# Chrome
powershell -ExecutionPolicy Bypass -File scripts/verify-runtime-browser.ps1 -Browser chrome -YowaspDir "C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455\yowasp\package\gen"

# Edge
powershell -ExecutionPolicy Bypass -File scripts/verify-runtime-browser.ps1 -Browser edge -Port 5180 -YowaspDir "C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455\yowasp\package\gen"
```

---

## 8. Final Verification Results

- **Focused Security & Runtime Tests** (`npx vitest run src/tests/p0812RuntimeSecurity.test.js src/tests/p074HybridExecutionAndLoading.test.jsx src/tests/p076LocalRuntimes.test.jsx`): **3/3 files, 27/27 tests passed**.
- **Full Vitest Suite** (`npx vitest run`): **80/80 files, 1091/1091 tests passed**.
- **ESLint** (`npm run lint`): **0 errors, 0 warnings**.
- **YoWASP Distribution Audit** (`node scripts/audit-yowasp-distribution.mjs --package-dir ...`): **exit 0, `reviewRequired: false`**.
- **Production Build, Bundle Budgets, Strict WASM, Native Algorithms/Libraries:** Executed via `npm run build`, `npm run check:budgets`, `npm run test:wasm:strict`, and `npm run verify:native` (see final verification summary).
