> **P09 status note:** Historical audit evidence. Python is no longer gated in the intended production candidate; Java remains restricted. Final audit and redistribution review pending.

# AlgoLens P08 Supply Chain and License Inventory

Cross-reference: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Dependency & Lockfile Security
- `npm audit`: 0 vulnerabilities (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`).
- `npm audit --omit=dev`: 0 vulnerabilities.
- `package-lock.json` present and used by CI (`npm ci`).

## Runtime Distributions (Local Evidence: `C:\Users\a2301\DeveloperTools\AlgoLens-Runtime-Evidence-20261213-010455`)
1. `@yowasp/clang@22.0.0-git20695-13`: npm tarball SHA-512 matched registry metadata (archive consistency, not publisher signing). License: ISC (YoWASP) + Apache-2.0 WITH LLVM-exception (LLVM/Clang/libc++) + MIT/BSD (wasi-libc).
2. `pyodide@0.27.4`: npm tarball SHA-512 matched registry metadata. License: MPL-2.0 (Pyodide) + PSF-2.0 (CPython). Historically gated; intended for public execution in the current candidate.
3. `@live-codes/java-wasm@0.1.0`: npm tarball SHA-512 matched registry metadata. License: Apache-2.0 (TeaVM/wrapper) + GPL-2.0-with-classpath-exception (OpenJDK javac/classlib). **Gated in production.**

## Root License & CI Hardening
- Root `LICENSE` is MIT for AlgoLens source code; third-party notices in `THIRD_PARTY_NOTICES.md` clarify upstream licenses for optional runtimes (updated Pyodide distribution note to reflect its gated status).
- Updated `.github/workflows/ci.yml` to declare top-level `permissions: contents: read` (least privilege).
