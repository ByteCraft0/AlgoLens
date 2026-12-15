# Code Studio Security Model

## 1. Threat Model

User-supplied code in `/code-studio` is treated as **untrusted**. Executing untrusted code via `eval()`, `new Function()`, or a bare Web Worker with unrestricted JS syntax could expose:

- Host globals (`globalThis`, `self`, `importScripts`)
- Network APIs (`fetch`, `XMLHttpRequest`, `WebSocket`)
- Storage APIs (`localStorage`, `sessionStorage`, `indexedDB`)
- Prototype-chain gadgets (`__proto__`, `constructor`, `prototype`)
- Denial-of-service loops and unbounded recursion

## 2. Defense-in-Depth Controls

1. **No Dynamic Code Evaluation**: The interpreter never calls `eval`, `Function`, or dynamic `import()`. User programs are parsed into an AST and interpreted node-by-node.
2. **Allowlist-Only Built-ins**: Only `console.log`, `Math.{floor,ceil,round,abs,min,max,sqrt,pow}`, `Array.isArray`, and `Array.{length,push,pop}` are reachable.
3. **Identifier & Keyword Blocking**: `FORBIDDEN_IDENTIFIERS` and `FORBIDDEN_KEYWORDS` are rejected at tokenization and parsing time before any evaluation begins.
4. **Null-Prototype Scope Maps**: Variable bindings use `Object.create(null)` so `Object.prototype` properties cannot leak into user scope.
5. **External Worker Termination**: Execution runs in a dedicated Web Worker (`codeStudioWorker.js`) supervised by `codeStudioWorkerClient.js`, which enforces a 3,000 ms wall-clock timeout via `worker.terminate()`.
6. **Sanitized Diagnostics & Local-Only Drafts**: Errors never leak local filesystem paths or credentials; drafts remain in account-scoped `localStorage` and are never transmitted externally.
