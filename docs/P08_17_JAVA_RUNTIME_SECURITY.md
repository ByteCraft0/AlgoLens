# AlgoLens P08.17 — Java Runtime Security & Architecture (`@live-codes/java-wasm@0.1.0`)

**Runtime ID:** `java-teavm`
**Pinned Distribution:** `@live-codes/java-wasm@0.1.0` (OpenJDK `javac` + TeaVM WasmGC)
**Production Status:** **Enabled inside Opaque-Origin Sandbox** (`executionEnabled: true`, with documented WasmGC heap limitation)
**Evidence Inspected:** `C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455\java-wasm\package\dist`

---

## 1. Compiler & Import Surface Investigation

Empirical compilation of `Main.java` (`System.out.println`, `Scanner`, `ArrayList`, `Collections.sort`) with `compiler.wasm` + `compile-classlib-teavm.bin` + `runtime-classlib-teavm.bin` established:
- TeaVM WasmGC modules require:
  - `env.memory` (`memory`)
  - `teavmMemory`: `notifyHeapResized`, `heapOffset` (global), `maxSize` (global)
  - `teavm`: `takeStackTrace`, `decorateException` (and WeakRef helpers)
  - `teavmDate`: `currentTimeMillis` (and Date helpers)
  - `teavmConsole`: `readStdin`, `putcharStdout`, `putcharStderr`
  - **14 `teavmJso` bootstrap functions:** `createFunction1`, `callFunction1`, `createClass`, `getProperty`, `defineFunction`, `defineStaticMethod`, `unwrapInt`, `wrapInt`, `isPrimitive`, `wrapObject`, `javaObjectToJS`, `unwrapJavaObject`, `isUndefined`, `stringBuiltinsSupported`.
- Runtime call tracing showed `teavmJso.createFunction1` is invoked by TeaVM's `main(String[] args, Runnable doneCallback)` wrapper with only two fixed bodies:
  1. `('str', 'return str;')`
  2. `('callback', "{if(typeof callback==='function'){callback();}}")`
- The previous `javaRuntime.worker.js` also called `WebAssembly.compile(generatedWasm)` without `{ builtins: ['js-string'] }`.

---

## 2. Host Capability Policy & Source Restrictions

Implemented in [javaImportPolicy.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/execution/runtimes/javaImportPolicy.js) and [javaSandboxHost.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/execution/runtimes/javaSandboxHost.js):
- **Source Policy (`validateJavaSourcePolicy`):** Rejects `org.teavm.jso` imports and `@JSBody`, `@JSMethod`, `@JSProperty`, `@JSFunctor`, `@JSIndexer` annotations before compilation.
- **Safe `createFunction1` Replacement (`createSafeTeaVMFunction1`):** Replaces `teavmJso.createFunction1` at `installImports` time with a pure-JS allowlisted dispatcher accepting **only** the two exact TeaVM runtime strings above (zero `new Function` at runtime call time). Deletes `teavmJso.global`, `apply`, `setProperty`, and `setPropertyPure`.
- **Strict Import Allowlist (`validateJavaModuleImportPolicy`):** Compiles `generatedWasm` with `{ builtins: ['js-string'] }`, validates all import descriptors against `JAVA_ALLOWED_IMPORTS`, and rejects `teavmFile.*`, `teavmAsync.*`, `teavmJso.global`, `teavmJso.apply`, `teavmJso.setProperty`, `teavmJso.createFunction2..31`, and any unapproved namespace.

---

## 3. Opaque-Origin Sandbox Isolation

Because `compiler.wasm-runtime.js` evaluates `new Function` in its top-level initialization loop and WasmGC objects live on the browser's GC heap, Java execution was moved out of same-origin workers into [javaSandboxHost.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/execution/runtimes/javaSandboxHost.js):
- **Opaque-Origin Iframe:** `<iframe sandbox="allow-scripts" data-testid="java-sandbox-iframe">` (no `allow-same-origin`, `allow-popups`, `allow-top-navigation`, `allow-forms`, or `allow-modals`).
- **Strict CSP:** `default-src 'none'; script-src 'unsafe-inline' blob: 'wasm-unsafe-eval' 'unsafe-eval'; worker-src blob:; connect-src 'none'; style-src 'none'; img-src 'none'; font-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none';`
- **Classic Disposable Blob Worker:** Transforms the single verified ESM export line of `compiler.wasm-runtime.js` (`export{x as defaults,t as load,e as wrapImport};`) for `importScripts`, locks down `fetch` (serving only the 5 SHA-256 verified assets from `https://algolens-verified.invalid/java-teavm/`), `XMLHttpRequest`, `WebSocket`, and `EventSource`.
- **Immediate Disposal:** `cancel()`, timeout (`30,000 ms` compile + `5,000 ms` exec), and `dispose()` terminate the worker and remove the `<iframe>`.

---

## 4. Memory Architecture & Explicit Limitation

1. **TeaVM Linear Memory (`env.memory`):** Bounded via `memory: { maxSize: 64 * 1024 * 1024 }` (64 MiB).
2. **TeaVM Alternative Target Investigation:** Inspected `compiler.wasm` methods; `generateWebAssembly` emits WasmGC only, and `generateJavaScript` emits V8 JS-heap objects (also GC-managed without a hard byte cap). Neither target provides a linear-memory-bounded managed object heap.
3. **Explicit WasmGC Heap Limitation:** WasmGC object allocations (`new byte[...]`, `ArrayList`, etc.) are managed by the browser's WasmGC garbage collector and **cannot be capped at a fixed byte limit by application code**. This is mitigated by running the entire compiler and generated program inside the disposable opaque-origin `sandbox="allow-scripts"` iframe (`connect-src 'none'`) with a `5,000 ms` execution timeout, `16,384` char output cap, `16,000` char source limit, and `64,000` byte project limit.

---

## 5. Empirical Verification & Supported Subset

- **Verified in Chrome (`158.0.8127.109`) & Edge (`159.0.4402.55`):** Multi-file `Main.java` + `Helper.java` with `Scanner` stdin (`JAVA:browser-acceptance`), `ArrayList` + `Collections.sort` (`[1, 2, 5, 8]`), and `org.teavm.jso` policy rejection all passed.
- **Unsupported Features (Documented):** `org.teavm.jso`, JNI, dynamic classloading, reflection-heavy frameworks, `java.nio.file`/host filesystem, and `try/catch` recovery for WasmGC hardware traps (`NullPointerException`/`ArrayIndexOutOfBoundsException`).
