# Third-Party Notices

AlgoLens application source code is licensed under the **MIT License** (see `LICENSE`).
Optional browser-native compiler and runtime components downloaded lazily at runtime are governed by their respective upstream open-source licenses. Third-party binaries do **not** become MIT-licensed merely because AlgoLens uses the MIT license.

---

## 1. YoWASP Clang / LLVM Toolchain (`@yowasp/clang`)

- **Version:** `22.0.0-git20695-13`
- **Source Repository:** <https://github.com/YoWASP/clang>
- **License:**
  - YoWASP wrapper (`@yowasp/clang`, `@yowasp/runtime`): **ISC License**
  - LLVM, Clang, LLD, and `libc++`: **Apache License 2.0 with LLVM Exceptions** (<https://github.com/llvm/llvm-project/blob/main/LICENSE.TXT>)
  - `wasi-libc`: **Apache-2.0 WITH LLVM-exception**, **MIT**, and **BSD-2-Clause**
- **Distribution:** Lazily downloaded on demand by the user in Runtime Manager, SHA-256 verified, and cached in browser IndexedDB. Not committed to the AlgoLens Git repository or bundled in the initial Vite payload.

## 2. Java WasmGC Runtime (`@live-codes/java-wasm`)

- **Version:** `0.1.0`
- **Source Repository:** <https://github.com/live-codes/java> and <https://github.com/Vsprocessing/teavm-javac> (commit `d1514ab`, fork of TeaVM `0.14.1`)
- **Licenses:**
  - `@live-codes/java-wasm` wrapper and TeaVM AOT compiler (`compiler.wasm-runtime.js`, `runtime-classlib-teavm.bin`): **Apache License 2.0**
  - OpenJDK `javac` and Java class library embedded in `compiler.wasm` and `compile-classlib-teavm.bin`: **GNU General Public License, version 2, with the Classpath Exception (GPL-2.0-with-classpath-exception)**
- **Corresponding Source:**
  - <https://github.com/Vsprocessing/teavm-javac>
  - <https://github.com/openjdk/jdk>
  - <https://github.com/live-codes/java>
- **Distribution:** Lazily downloaded on demand by the user in Runtime Manager, SHA-256 verified, and cached in browser IndexedDB.

## 3. Pyodide WebAssembly Python Runtime

- **Version:** `0.27.4`
- **Source Repository:** <https://github.com/pyodide/pyodide>
- **License:** **Mozilla Public License 2.0 (MPL-2.0)** (Pyodide) and **Python Software Foundation License 2.0 (PSF-2.0)** (CPython)
- **Distribution:** Intended for lazy browser download in the production candidate; integrity and isolated runtime checks recorded. Deployed acceptance remains pending.

## 4. Application Frontend Dependencies

- **React / React DOM / React Router:** MIT License
- **Monaco Editor (`monaco-editor`, `@monaco-editor/react`):** MIT License
- **Tailwind CSS / Lucide React:** MIT License / ISC License
- **Supabase JS Client (`@supabase/supabase-js`):** MIT License

## Release review

Java runtime is local-development only in the current candidate. Upstream license labels and source links above are recorded project evidence, not a complete redistribution audit. Verify exact license texts, notices, transitive components and corresponding-source obligations before distributing or mirroring assets. See [asset and license review](docs/P09_ASSET_AND_LICENSE_REVIEW.md).
