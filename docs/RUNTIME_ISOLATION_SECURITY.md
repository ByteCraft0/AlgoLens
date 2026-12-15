# AlgoLens — Runtime Isolation & Execution Security (P07.4)

## 1. Educational JavaScript Subset (`src/codestudio/interpreter/`)

- **Execution Model**: Custom tokenizer, recursive-descent parser, and bounded AST interpreter running inside a dedicated Web Worker (`codeStudioWorker.js`).
- **Host Isolation**: No `eval()`, no `new Function()`, no DOM access, and no access to `window`, `document`, `localStorage`, `fetch`, or Supabase auth clients.
- **Resource Limits**: Bounded AST node/step limits (`CODE_STUDIO_LIMITS`), bounded output/trace snapshots, and external hard termination via `worker.terminate()` on wall-clock timeout or user cancellation.

## 2. Python Browser Runtime (`src/codestudio/pythonSandboxClient.js`)

- **Isolation Boundary**: Executes inside a hidden `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`. Because it has an opaque `null` origin:
  - Cannot access parent DOM, `window.parent` objects, `localStorage`, `sessionStorage`, `indexedDB`, or browser cookies.
  - Cannot access Supabase auth sessions or application memory.
- **Content Security Policy**: `default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/pyodide/v0.27.4/full/; connect-src https://cdn.jsdelivr.net/pyodide/v0.27.4/full/;`.
- **Network & Package Lockdown**: Immediately after Pyodide initialization, `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon`, `pyodide.loadPackage`, and `pyodide.loadPackagesFromImports` are overridden to reject/block arbitrary network requests and dynamic package downloads.
- **External Cancellation & Cleanup**: Cancellation and wall-clock timeouts destroy the `<iframe>` DOM node (`iframe.remove()`). Namespace `_algolens_ns` is cleared between runs, and `resetOnAccountChange()` tears down the sandbox on logout/account switch.
- **GitHub Pages Compatibility**: Compatible with GitHub Pages static hosting without requiring custom COOP/COEP headers.

## 3. Remote Compiler Gateway (`supabase/functions/execute-code/`)

- **Untrusted Code Isolation**: Delegated to external Judge0 `isolate` containers with CPU, wall-clock, memory, process, filesystem, and network restrictions.
- **Credential Protection**: Provider keys exist only in server-side Edge Function secrets; client sends only Supabase JWT + validated `{ languageId, entryFile, source, stdin }`.
