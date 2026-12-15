# P08.12.1 — Critical Runtime Security Corrections

**Status: INCOMPLETE — release blocked.** Unsafe production execution paths with unresolved integrity requirements are disabled. Java import and memory controls are implemented in code, but could not be verified in a real browser during this run. No completion or release claim is made.

## Pre-edit preservation

Before modifying source in this phase, a durable archive was created and opened successfully. It contains 2,574 repository entries and excludes `.git`, `node_modules`, build outputs, coverage, and `.env*` files:

`C:\Users\a2301\.codex\visualizations\2026\12\12\01a26b1e-ed16-7a21-947e-0e3ba7377661\AlgoLens-P08.12.1-pre-edit.zip`

The repository was on `feature/production-final-p06-p10` at `893a068575e9cf0c11f993006a0b17c8824c9900` before edits. Existing user changes were preserved; no commit, push, merge, release, or deployment was performed.

## Corrections

| Runtime | Finding and change | Current state |
| --- | --- | --- |
| Python / Pyodide | The loader, JavaScript glue, WASM, standard library, and package metadata do not have a maintained complete SHA-256 asset graph. A versioned URL does not authenticate all code that can execute. Production client initialization and execution now fail closed; the inert iframe document uses `default-src 'none'`, and the language capability/banner reports the reason. | **Disabled** until every executable asset is pinned and verified before use. |
| C/C++ / YoWASP | Original bundle bytes are checked against the existing pin, then rewritten. The transformed bytes now must also match an independent `transformedSha256` pin. The manifest explicitly has no such pin, so the transform rejects and the runtime manager prevents installation and execution. No digest was fabricated. | **Disabled** until the transformed bundle digest is independently established and pinned. |
| Java / TeaVM | The generated WasmGC module is compiled and its import descriptors are checked before `runtime.load`. Only function imports in `teavmConsole`, `teavmDate`, and `teavmMath` are accepted; the runtime-provided function must exist in the import object. TeaVM automatic imports are disabled and a 64 MiB maximum is requested. | **Disabled** until the pinned runtime’s import and memory behavior is verified in a supported real browser. |

The TeaVM loader documents an `installImports` hook, `noAutoImports`, and `memory.maxSize` in bytes (with a much larger default), which informed the worker settings: [TeaVM loader API](https://teavm.org/docs/wasm-gc-backend/loader.html). The pinned Java runtime was not exercised in a browser in this environment, so this documentation and source-level checks do not establish that the shipped browser runtime honors the requested ceiling in practice.

## Browser verification

An isolated ChatGPT in-app browser profile was used for the attempt. Vite was running locally at `127.0.0.1:5173`, but navigation to both `http://127.0.0.1:5173/` and `http://localhost:5173/` returned `net::ERR_CONNECTION_TIMED_OUT`. Therefore there was no real-browser execution, CSP observation, compiler memory measurement, or confirmation that the pinned TeaVM runtime accepted these settings. This is a concrete environment blocker, not a passing isolation test.

## Verification

- Focused regression: **3 test files, 22 tests passed** (`p073Corrections`, `p074HybridExecutionAndLoading`, `p0812RuntimeSecurity`).
- Final full Vitest after the Python and Java fail-closed gates: **80 test files, 1,088/1,088 tests passed** (90.23 seconds).
- Final focused regressions after the Java gate: **3 test files, 24 tests passed** (`p074HybridExecutionAndLoading`, `p076LocalRuntimes`, `p0812RuntimeSecurity`).
- `npm run lint`: passed with zero warnings after final changes.
- `npm run build`: passed after final changes.
- `npm run check:budgets`: JavaScript entry and initial JS budgets passed; deferred chunk checks passed. The script reports main CSS **127.93 kB raw** against an **85 kB** target (21.09 kB gzip), so the CSS raw target remains missed; command exits successfully with this note.
- `npm run test:wasm:strict`: passed; 10-pilot WASM parity, 34 cases, ABI `0x10500`; **12 tests passed**.
- Dependency audits were not repeated because the owner supplied current same-tree full and production audit results of zero vulnerabilities, and this phase did not change dependencies. No toolchain installation or historical GCC/DNS troubleshooting was repeated.
- The owner’s December 12, 2026 Windows results are carried forward as owner-reported: GCC/G++ 16.2.0 MSYS2 UCRT64; full and production npm audits both zero vulnerabilities; canonical C integrity 184/184; educational native verification 5,481/5,481; five standalone libraries passed; C and C++ CMake Release 4/4 each; Vitest 1,087/1,087 in 80 files in 60.23s; P08.12 runtime security tests 7/7. Those results predate P08.12.1 source changes and are not represented as rerun here. No toolchain installation or historical GCC/DNS troubleshooting was repeated.
- Windows sanitizer support remains unavailable. Linux sanitizer success is owner-reported; full logs and instrumentation coverage remain unverified.

## Remaining release blockers

1. Produce and independently review a complete Pyodide executable-asset SHA-256 manifest, or keep Python disabled.
2. Establish the transformed YoWASP bundle digest from the exact pinned source and deterministic rewrite, review it independently, pin it, and verify the compiler’s actual linker maximum with the pinned browser compiler; otherwise keep C/C++ disabled.
3. Run the affected execution fixtures in a supported real browser using an isolated profile. Verify Java’s actual TeaVM imports and memory behavior. Do not infer browser isolation from jsdom.
4. Confirm browser behavior for cancellation, hostile or unexpected module imports, and the C/C++ output and memory ceilings before marking P08.12.1 complete.

Until those checks pass or the affected runtime paths remain disabled, P08.12.1 is incomplete. Python, C/C++, and Java remain disabled in production at this checkpoint.
