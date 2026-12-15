# AlgoLens P08.17 — Python Runtime Security & Architecture (`pyodide@0.27.4`)

**Runtime ID:** `python-pyodide`
**Pinned Distribution:** `pyodide@0.27.4` (CPython 3.12.7)
**Production Status:** **Enabled** (`executionEnabled: true`)
**Evidence Inspected:** `C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455\pyodide\package`

---

## 1. Exact Distribution & Dependency Investigation

Inspection of `pyodide@0.27.4` established:
- `pyodide.asm.wasm` (10,103,262 bytes) exports **no** internal memory (`Memory exports: []`) and **imports** `env.memory` (`Memory imports: [{ module: 'env', name: 'memory', kind: 'memory' }]`).
- `pyodide.asm.js` (1,253,794 bytes) checks `if (Module["wasmMemory"]) { wasmMemory = Module["wasmMemory"]; }` before falling back to `new WebAssembly.Memory({ initial: INITIAL_MEMORY/65536, maximum: 4294967296/65536 })`.
- `pyodide-lock.json` (108,802 bytes) declares 340 optional packages whose wheels are **not** bundled in the npm tarball.
- Bootstrapping `_createPyodideModule(settings)` directly inside the sandboxed worker with `python_stdlib.zip` (2,358,893 bytes) mounted to `/lib/python312.zip` and `pyodide-lock.json` passed via `API.lockFilePromise` eliminates `pyodide.js`/`pyodide.mjs` dynamic `fetch`/`importScripts` calls and requires **zero** binary or source modifications to any upstream Pyodide file.

### Pinned Core Asset Manifest (`RUNTIME_MANIFEST['python-pyodide']`)

| Asset Key | Relative Path | Bytes | Upstream SHA-256 |
| :--- | :--- | ---: | :--- |
| `pyodide/pyodide.asm.js` | `pyodide.asm.js` | 1,253,794 | `5a84ad4ad314c2c6d0a165baa6c03339999c87f26cfb74c4de0aaa6f1214f390` |
| `pyodide/pyodide.asm.wasm` | `pyodide.asm.wasm` | 10,103,262 | `c9d86821130648df7cfda3c463047f44c08cfbeaed5272dc968b8b1db8fd399e` |
| `pyodide/python_stdlib.zip` | `python_stdlib.zip` | 2,358,893 | `c09fdf66a95f7bdc52dcbb09d73c599e57ec45eecc24b37e6e407312d9a9ddb1` |
| `pyodide/pyodide-lock.json` | `pyodide-lock.json` | 108,802 | `faf73d755b064c490d23b8f15f16dbd4dfdc3c5d1d2b7a8628443bd1b60b05e7` |

**Total Core Payload:** `13,824,751` bytes (~13.2 MiB).

---

## 2. Verified Asset Pipeline

1. **Retrieval (`runtimeManager.js`):** Fetches from `https://cdn.jsdelivr.net/npm/pyodide@0.27.4/` (or configured `VITE_RUNTIME_ASSETS_BASE_URL` on approved origins) with `redirect: 'error'`, `cache: 'no-store'`, and streaming byte-length bounds.
2. **Pre-Cache & Pre-Use Verification (`runtimeCache.js` + `runtimeIntegrity.js`):** Every asset is checked for exact byte length and SHA-256 before IndexedDB storage and again on every cache read (`loadVerifiedAssets('python-pyodide')`). Corrupted cache records are rejected and deleted.
3. **Zero Unverified Downloads:** The verified `ArrayBuffer`s are transferred directly to the sandbox iframe and Blob Worker; `loadPackage` and `micropip` are disabled (`sys.modules['micropip'] = None`), and CSP `connect-src 'none'` blocks any network requests from the sandbox.

---

## 3. Opaque-Origin Isolation & Interop Boundary

Implemented in [pythonSandboxClient.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/pythonSandboxClient.js):
- **Iframe Sandbox:** `<iframe sandbox="allow-scripts" data-testid="python-sandbox-iframe">` (no `allow-same-origin`, no `allow-popups`, no `allow-top-navigation`, no `allow-forms`, no `allow-modals`) -> opaque `null` origin with zero access to app cookies, `localStorage`, `sessionStorage`, `IndexedDB`, or parent globals.
- **Strict CSP:** `default-src 'none'; script-src 'unsafe-inline' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; style-src 'none'; img-src 'none'; font-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none';`
- **Disposable Blob Worker:** Loads `pyodide.asm.js` from a revoked `Blob` URL, locks down `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, and post-bootstrap `importScripts`.
- **Message Validation:** Parent and iframe validate `event.source`, `__algolensPython: true`, per-instance `channelId`, and `jobId`.
- **Restricted JS Interop:** Passes `jsglobals: Object.freeze(Object.create(null))` into Pyodide; verified in Chrome & Edge that `import js` exposes zero browser globals (`hasattr(js, 'fetch') == False`, `localStorage == False`, `parent == False`).

---

## 4. Enforceable Resource Limits

- **WASM Linear Memory:** `new WebAssembly.Memory({ initial: 320, maximum: 2048 })` — **20 MiB initial, 128 MiB hard ceiling**. Empirical Node & Chrome/Edge tests confirmed `bytearray(200 * 1024 * 1024)` and gradual 8 MiB allocations hit `MemoryError` (at 126.38 MiB) without exceeding 128 MiB, leaving Python alive.
- **Memory Distinction:** The 128 MiB ceiling bounds CPython's WASM linear memory (Python heap + MEMFS). JavaScript-side wrapper memory and overall browser-process memory remain separate host resources without a hard JS ceiling, isolated inside the disposable opaque-origin iframe + worker.
- **Input/Output/Time Bounds:** `MAX_SOURCE_LENGTH = 12,000` bytes, `MAX_PROJECT_SIZE = 64,000` bytes, `MAX_FILES = 10`, `MAX_INPUT_SIZE = 2,000` bytes, `MAX_OUTPUT_CHARS = 16,384`, `MAX_OUTPUT_LINES = 200`, `EXEC_TIMEOUT_MS = 5,000` ms, `INIT_TIMEOUT_MS = 45,000` ms. Timeout/cancel/dispose terminates the worker and removes the `<iframe>`.

---

## 5. Empirical Verification & Limitations

- **Verified in Chrome (`158.0.8127.109`) & Edge (`159.0.4402.55`):** Multi-file `import helper` + `input()` (`PY:browser-acceptance`), stdlib (`math`, `json`, `heapq`), recursion, `jsglobals` isolation (`720 [1, 2, 3] False`), `SyntaxError` reporting, and 128 MiB `MemoryError` enforcement all passed.
- **Documented Limitations:** Standard library only (no `numpy`, `scipy`, or dynamic `pip` packages); `5,000 ms` execution timeout; 128 MiB WASM linear-memory ceiling.
