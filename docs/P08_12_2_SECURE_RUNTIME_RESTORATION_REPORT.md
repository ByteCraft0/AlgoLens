# P08.12.2 Secure Runtime Restoration Report

**Status: incomplete and release-blocked.** The phase adds security checks, a fail-closed production policy, automated regression coverage, distribution-audit tooling, and an isolated local browser harness. It does not restore C/C++, Python, or Java execution because the pinned upstream payloads and the necessary independent and browser evidence are not available in this environment. No integrity digest was fabricated and no production gate was removed.

## Scope and preservation

- Repository: `C:\Users\a2301\Desktop\AlgoLens`
- Branch/HEAD: `feature/production-final-p06-p10` / `893a068575e9cf0c11f993006a0b17c8824c9900`
- Existing P07/P08 working-tree edits were preserved. No commit, push, merge, release, or deployment was made.
- A pre-edit archive was created and verified readable before source changes: `C:\Users\a2301\.codex\visualizations\2026\12\12\01a26b1e-ed16-7a21-947e-0e3ba7377661\AlgoLens-P08.12.2-pre-edit.zip`. It contains 2,576 repository entries and excludes `.git`, dependencies, generated build/coverage outputs, and environment files.
- All five languages remain available for educational source viewing/editing. Execution availability is controlled centrally by `RUNTIME_MANIFEST`; unavailable execution cannot be invoked via the controller's direct, benchmark, and Test Case Manager paths.

## Per-language findings

| Language | Implemented corrections | Actual boundary and enforceable limits | Integrity evidence | Automated and browser verification | Production status / blockers |
|---|---|---|---|---|---|
| JavaScript subset | Kept the local AST interpreter in its worker; added isolated browser fixtures and disposal/repeated-run probes. | Worker plus interpreter step limits are the execution design; this is not an OS process boundary. Browser policy checks use local origin and Web Crypto. | Bundled application code; no external runtime asset graph. | Unit/controller coverage passed. Local real-browser acceptance is pending; see below. | **Enabled** for the educational JavaScript subset only. It is not full ECMAScript. |
| C | Added pre-instantiation WASM memory-section validation, strict WASI import validation, and deterministic YoWASP transformation candidate tooling. | Rejects malformed headers/sections, unbounded memories, shared or memory64 memories, any defined maximum above 64 MiB, and aggregate defined-memory maxima above 64 MiB. Imported memories are rejected because only allowlisted WASI function imports are accepted. WASI has no host filesystem or network capability and output is bounded. This caps generated program linear memory; it does not cap compiler-worker or browser-process memory. | Existing pinned source asset hashes are checked; a reproducible audit script validates exact package version/assets and reports the transformed digest as a review candidate. Independent transformed digest is still absent (`null`), so production transformation refuses to proceed. | Synthetic policy tests passed. No actual module from the pinned compiler could be generated/checked here. Real-browser test did not establish execution acceptance. | **Disabled.** Exact distribution and independently reviewed transformed digest, actual compiler-generated memory fixtures, and browser execution evidence remain blockers. |
| C++ | Same compiler, transformation, and WASI host protections as C. | Same C limits. Single-file compilation is supported by the existing path; exceptions are disabled. | Same shared YoWASP distribution evidence gap. | Same as C. | **Disabled.** Same blockers as C. |
| Python | Kept the existing fail-closed runtime policy and added a distribution-audit script that inventories Pyodide 0.27.4 core files and lock metadata. | Opaque-origin iframe restrictions apply to the designed sandbox, but there is no verified complete executable-asset graph and no hard application-level memory ceiling. Worker termination and timeouts are not memory caps. | The exact npm package was not locally cached or retrievable during this phase. No complete asset hashes were independently established. Pyodide's deployment documentation identifies the loader, JS/WASM runtime, standard library, package metadata, and lock file, while also describing dynamically loaded packages; these must all be accounted for before enablement ([deployment documentation](https://pyodide.org/en/0.27.4/usage/downloading-and-deploying.html), [JS API](https://pyodide.org/en/0.27.4/usage/api/js-api.html)). | Fail-closed controller tests passed. Browser harness probes the safety gate, synthetic integrity mismatch, and corrupt-cache deletion. No successful Python execution was claimed. | **Disabled.** Full transitive asset verification and enforceable memory policy are unresolved. |
| Java | Replaced broad TeaVM import namespaces with exact function allowlists for `teavmConsole.readStdin`, `putcharStdout`, and `putcharStderr`; rejects unexpected modules, functions, and non-function imports. Existing worker preflights module imports and configures `noAutoImports` and a 64 MiB linear-memory option. | The option limits linear memory only. It does not cap the WasmGC object heap or browser-process memory. Compilation/execution cancellation and cleanup have automated coverage but were not validated against the exact pinned TeaVM runtime in a real browser. | Manifest asset pins exist, but exact pinned TeaVM distribution/runtime behavior could not be inspected in this environment. | Import-policy and fail-closed tests passed. Real-browser compatibility, import behavior, and resource cleanup remain unverified. | **Disabled.** Exact distribution inspection, supported browser verification, and a satisfactory WasmGC heap policy are unresolved. |

## Distribution evidence procedure

`scripts/audit-yowasp-distribution.mjs` and `scripts/audit-pyodide-distribution.mjs` do not download or trust packages. They verify package version and pinned asset bytes against the repository manifest, inventory required files, and emit candidate data for independent review. The YoWASP script exits with review-required status while the independent transformed digest is unset. Pyodide's tool similarly does not bless a digest merely because it computed one locally.

The exact package archives were not available in the local npm cache and registry access did not complete in this run. When registry access is available, the owner can collect reproducible evidence in PowerShell without installing the packages into the application:

```powershell
$repo = 'C:\Users\a2301\Desktop\AlgoLens'
$evidenceDir = Join-Path $env:TEMP 'algolens-p08122-runtime-evidence'
New-Item -ItemType Directory -Force -Path $evidenceDir | Out-Null

npm pack '@yowasp/clang@22.0.0-git20695-13' --pack-destination $evidenceDir
npm pack 'pyodide@0.27.4' --pack-destination $evidenceDir
npm pack '@live-codes/java-wasm@0.1.0' --pack-destination $evidenceDir

New-Item -ItemType Directory -Force -Path (Join-Path $evidenceDir 'yowasp'), (Join-Path $evidenceDir 'pyodide'), (Join-Path $evidenceDir 'java-wasm') | Out-Null
tar -xzf (Join-Path $evidenceDir 'yowasp-clang-22.0.0-git20695-13.tgz') -C (Join-Path $evidenceDir 'yowasp')
tar -xzf (Join-Path $evidenceDir 'pyodide-0.27.4.tgz') -C (Join-Path $evidenceDir 'pyodide')
tar -xzf (Join-Path $evidenceDir 'live-codes-java-wasm-0.1.0.tgz') -C (Join-Path $evidenceDir 'java-wasm')

node (Join-Path $repo 'scripts/audit-yowasp-distribution.mjs') --package-dir (Join-Path $evidenceDir 'yowasp/package')
node (Join-Path $repo 'scripts/audit-pyodide-distribution.mjs') --package-dir (Join-Path $evidenceDir 'pyodide/package')
Get-ChildItem (Join-Path $evidenceDir 'java-wasm/package') -Recurse -File | Get-FileHash -Algorithm SHA256
```

The npm registry's package integrity metadata and these independent file hashes must be retained with the review. Java's hash listing is evidence collection only; the exact asset graph and runtime behavior still need review. Do not copy candidate digest output into production pins without an independent review and actual generated-module/browser checks.

## Browser acceptance

The local harness is `scripts/verify-runtime-browser.ps1`. It starts Vite only on loopback, launches installed Chrome or Edge headlessly with a fresh temporary profile, synthetic fixtures, and no real account credentials, then removes that profile. It exercises visible language capabilities, Web Crypto, synthetic integrity mismatch rejection, IndexedDB corruption deletion, enabled-runtime execution fixtures, production safety gates, repeated JS execution, and disposed-controller cleanup. It returns **blocked** when the disabled language gates are functioning, so a passing process exit is not expected until restoration work is complete. One isolated Edge attempt in this phase did not return a harness summary; the CDP evaluation stalled and was interrupted. No real-browser acceptance is claimed. Follow-up process/temp-profile inspection found no leftover matching processes or profile directories.

Owner command:

```powershell
Set-Location 'C:\Users\a2301\Desktop\AlgoLens'
& .\scripts\verify-runtime-browser.ps1 -Browser auto
```

Use `-Browser chrome` or `-Browser edge` to select a specific installed browser. The harness currently does not simulate every requested hostile behavior (for example, a real external-network denial attempt, timeout/cancellation under an executing C/Python/Java payload, or actual runtime memory exhaustion); those require runtime restoration and browser-specific acceptance fixtures. Browser acceptance must not be claimed from mocked/unit tests.

## Verification results

Run in this P08.12.2 working tree:

- Focused runtime tests: `npx vitest run src/tests/p074HybridExecutionAndLoading.test.jsx src/tests/p076LocalRuntimes.test.jsx src/tests/p0812RuntimeSecurity.test.js` — **3 files, 27 tests passed**.
- Full Vitest: **80 files, 1,091 tests passed**, duration 115.69 seconds.
- `npm run lint` — passed.
- `npm run build` — passed (3,621 modules).
- `npm run check:budgets` — JavaScript entry/initial/deferred budgets passed; raw CSS was 127.93 KB against an 85 KB target (gzip 21.09 KB), a budget miss in this run.
- `npm run test:wasm:strict` — passed, 10 pilots / 34 parity cases, ABI `0x10500`, 12 tests.
- `node --check` for the local browser harness and both distribution audit scripts — passed.
- `git diff --check` — passed; Git printed line-ending normalization warnings for existing edited files.
- Owner-reported before P08.12.1 (not rerun for this phase): full and production npm audits each reported zero vulnerabilities; canonical C integrity 184/184; educational native verification 5,481/5,481; five standalone libraries passed; C and C++ CMake Release verification 4/4 each. Windows sanitizer support remains unavailable. Linux sanitizer success was previously owner-reported, with full logs and instrumentation coverage unverified.

## Remaining release blockers

1. Obtain and retain the exact pinned upstream distributions; independently review the full executable asset graphs and registry integrity metadata.
2. Independently establish and pin the deterministic YoWASP transformed digest; generate actual compiler output with memories at/beyond policy and verify imports, outputs, cancellation, and cleanup.
3. Establish a verified Pyodide indirect-load closure and a defensible memory policy or keep Python disabled.
4. Inspect exact TeaVM import installation and `noAutoImports` behavior, run supported browser execution and cleanup tests, and determine how to handle the WasmGC heap ceiling or keep Java disabled.
5. Run the local browser acceptance harness after restoring verified runtimes and complete the untested network, cancellation/timeout, memory, output, and route-cleanup cases.

P08.12.2 remains incomplete. This report does not authorize or perform a release. Stop here; no P08.13 work was started.
