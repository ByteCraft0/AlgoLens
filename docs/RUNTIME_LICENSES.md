> **P09 status note:** Current candidate: Java local development only; Python intended for public execution. Exact redistribution obligations remain subject to review.

# Runtime Licenses & Redistribution Compliance (P07.6)

| Runtime ID | Component | Exact Version | Upstream Repository | License(s) | Redistribution & Source Obligations |
|---|---|---|---|---|---|
| `js-ast` | AlgoLens AST Interpreter | `1.0.0` | `https://github.com/ByteCraft0/AlgoLens` | `MIT` | Built-in; covered by AlgoLens MIT license. |
| `python-pyodide` | Pyodide + CPython | `0.27.4` (Python `3.12`) | `https://github.com/pyodide/pyodide` | `MPL-2.0`, `PSF-2.0` | Loaded lazily from pinned CDN; retain MPL-2.0 notices. |
| `clang-wasi` | `@yowasp/clang` (LLVM/Clang/LLD + `wasi-libc` + `libc++`) | `22.0.0-git20695-13` | `https://github.com/YoWASP/clang` | `ISC`, `Apache-2.0 WITH LLVM-exception`, `MIT`, `BSD-2-Clause` | Permissive redistribution; retain copyright & LLVM-exception notices in `THIRD_PARTY_NOTICES.md`. |
| `java-teavm` | `@live-codes/java-wasm` (TeaVM + OpenJDK `javac`) | `0.1.0` | `https://github.com/live-codes/java` | `Apache-2.0`, `GPL-2.0-with-classpath-exception` | GPLv2+CE applies to embedded OpenJDK `javac` & SDK; retain `THIRD_PARTY_NOTICES.md` with upstream source links (`openjdk/jdk`, `Vsprocessing/teavm-javac`). |

## Compliance Notes

1. **No Proprietary / Restricted Runtimes:** Commercial or restricted-self-hosting runtimes (such as CheerpJ Community CDN-only builds) were rejected in favor of open-source, self-hostable distributions.
2. **GitHub Pages & Static Hosting:** None of the selected runtimes require `SharedArrayBuffer` or custom `COOP`/`COEP` server headers.
3. **Self-Hosting Override:** Owners can host verified copies of the pinned assets on GitHub Releases or a static origin and set `VITE_RUNTIME_ASSETS_BASE_URL` without modifying application code.
