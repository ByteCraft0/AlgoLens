# Phase 02.2.2 CI correction

Version `1.2.2` · `feature/phase02-2-2-native-libraries` · starting HEAD `df918d34d1f5c14548ef5778f50945e87b1b271a`

## What failed

The checkout started clean and tracked the feature branch on `origin` (`ByteCraft0/AlgoLens`). The preceding stable main baseline was `bd88da08bca5d983faa3c7253e4c5d65fd1b0659`. GitHub's Actions API confirmed failures in both standalone jobs and success in both Node.js jobs and the original multilingual job. The historical job-log API returned HTTP 403 for the two failed jobs. [PR #13 CI run](https://github.com/ByteCraft0/AlgoLens/actions/runs/47403312708)

- **GCC Release compilation.** CMake Release defines `NDEBUG`. That removes the C assertions and leaves parameters such as `actual` and `expected` unused in `check_sorted_equal`. A copy of the pre-fix file compiled with `gcc -std=c99 -O3 -DNDEBUG -Wall -Wextra -Werror -pedantic -I libraries/c/include -fsyntax-only` exited 1 with those two diagnostics. The corrected file exited 0 with the same flags. This reproduces the diagnostic family reported from Ubuntu using Windows MinGW GCC.
- **Windows Release execution.** The same macro removes calls that populate C output structs inside assertions. The following unconditional free helpers can then read uninitialized pointers. Releases of the C++ test also lose correctness checks and operations embedded in assertions. The old verifier already passed Release to both build and CTest, and both projects registered tests by target name. There was no configuration mismatch, filename-extension assumption, or runtime fixture lookup in those C/C++ tests. A diagnostic build of the original C test with `-DNDEBUG` and without strict warning flags printed its nominal 415-case count and exited 0 locally, even though the compiler had removed the assertions. The hosted Windows exception remains unconfirmed.
- **Subprocess output.** Synchronous child-process failures previously surfaced Node's raw error object and byte buffers. The shared runner now captures UTF-8 stdout and stderr and reports the stage, command, argument array, working directory, status, and any spawn error or signal. The verifier forwards the child exit status where available. The diagnostic regression runs a real child that exits 7.
- **Installed packages.** The checkout versions intentionally reused files under `implementations/` and shared contract data. Direct artifacts from the library subdirectories lacked those dependencies. The packaging command stages the same checked-in files and contract JSON in a temporary directory, then builds the wheel and tarball there. The staged JavaScript imports point at packaged files, and installed Python resolves bundled data before its checkout fallback.

## Changes by file

| Files | Correction |
|---|---|
| `libraries/c/tests/test_algolens.c`, `libraries/cpp/tests/test_algolens_cpp.cpp` | Undefine `NDEBUG` within each test translation unit before the assertion header. Debug and Release execute the same checks while Release library objects retain their normal optimized flags. |
| `libraries/c/CMakeLists.txt`, `libraries/cpp/CMakeLists.txt` | Register both consumer examples by CMake target so CTest resolves the executable and configuration. Keep the compiler warning flags, existing suites, and benchmark builds. |
| `.github/workflows/ci.yml` | Preserve all five job instances. Select GCC/G++ and Unix Makefiles on Ubuntu, and GCC/G++ with Ninja Multi-Config on Windows. Both standalone jobs run strict Debug and Release builds, the artifact installation check, and the subprocess diagnostic test. |
| `scripts/verify-native-libraries.mjs`, `scripts/native-command.mjs`, `scripts/native-command.test.mjs` | Keep available direct GCC/G++ builds and require CMake/CTest in strict mode. Configure separate build directories with spaces, select matching configurations, fail when CTest discovers no tests, and show test output. Quote Java source paths in the compiler argument file, compile as UTF-8 for Java 17, and build tests and examples against the JAR. |
| `scripts/package-native-libraries.mjs`, `libraries/python/pyproject.toml`, `libraries/python/algolens/_loader.py`, `libraries/python/algolens/contracts.py` | Stage 59 educational sources per package plus contract metadata. Install artifacts into temporary consumers and check all 59 public algorithm names and representative calls. |
| `libraries/javascript/README.md`, `libraries/python/README.md`, `docs/PHASE_02_2_2_NATIVE_LIBRARIES_REPORT.md`, this report | Document the artifact build entry point and verification results. |

## Local verification

Local Windows verification used Node.js 24.20.0, Python 3.14.7, MinGW GCC/G++ 6.3.0, CMake/CTest 4.5.1, Ninja 1.13.2, and Temurin JDK 17.0.21.1. CMake, Ninja, JDK and the packaging backend were unpacked temporarily.

| Command or check | Result |
|---|---|
| `npm run lint` | Exit 0. |
| `npm run test:coverage` | Exit 0. 524 tests across 28 files. Coverage was 90.38% statements, 80.66% branches, 79.12% functions, and 91.43% lines. |
| `npm run build` | Exit 0. Main bundle `index-hSynNH9S.js` was 534.72 kB raw and 115.89 kB gzipped. The build emitted 84 files totaling 4,182,691 bytes. |
| `npm audit` and `npm audit --omit=dev` | Both exited 0 with zero vulnerabilities when permitted to reach the registry. |
| `node scripts/verify-algorithms.mjs --with-libraries` | Exit 0. Original C, C++, JS, and Python harnesses passed 332 cases each. The first invocation completed Java's static checks and skipped runtime because the temporary JDK had not yet been added to PATH. |
| `node scripts/verify-algorithms.mjs --with-libraries --require-all` | Exit 0 with the temporary JDK 17 and Ninja Multi-Config on PATH. The original Java harness compiled all 59 classes and passed 333 of 333 cases. The delegated standalone verifier passed the direct builds, all eight CTest entries across both configurations, and the Python, JavaScript and JAR checks. |
| `node scripts/verify-native-libraries.mjs --require-all` | C and C++ passed in Debug and Release using MinGW Makefiles and Ninja Multi-Config. C passed 415 cases and C++ passed 345 per configuration, and both CTest examples ran. Python passed 6 methods and JavaScript passed 4 tests, with both examples executed. |
| Java staging, `javac --release 17`, `jar --create`, and JAR consumption | All 59 Java implementation sources staged. The standalone JAR was 51,030 bytes. Its consumer test passed 384 cases and its example ran. |
| `node scripts/package-native-libraries.mjs --no-build-isolation` | Exit 0 with temporary setuptools on the build process's Python path. Installed `algolens-1.2.2-py3-none-any.whl` into a fresh virtual environment outside the checkout, loaded all 59 modules, verified all 59 callables, and ran three representative calls. Installed `algolens-native-js-1.2.2.tgz` offline into a fresh npm project outside the checkout, checked all 59 named exports and the four subpath entries, and ran three representative calls. |
| `node scripts/package-native-libraries.mjs` | Exit 0 with default Python build isolation, matching the CI command. The wheel was 43,801 bytes and the npm tarball was 23.6 kB. Both isolated installs passed again. |
| `node --test scripts/native-command.test.mjs` | Exit 0. One diagnostic regression passed. |
| `node scripts/verify-native-libraries.mjs --lang=c --require-all` with CMake absent from PATH | Exited 1 and reported that strict mode requires CMake and CTest. |
| LF-normalized canonical integrity and Git checks | 59 of 59 canonical C hashes matched. The 295 educational files under `implementations/` have no diff. The existing regression suite verified all 295 public APIs. `git diff --check` passed. |

For both native languages, strict verification invoked the following sequence for each configuration. It also compiled and executed the available direct GCC/G++ suites and examples.

```text
cmake -S <source> -B <build> -DCMAKE_BUILD_TYPE=<Debug|Release>
cmake --build <build> --config <Debug|Release>
ctest --test-dir <build> -C <Debug|Release> --output-on-failure --no-tests=error --verbose
```

The portable artifact entry point is `node scripts/package-native-libraries.mjs <output-directory>`. Omit the directory for verification only. The build uses Python build isolation by default, and the two consumer installations use only the local artifacts.

## Hosted acceptance

Both GitHub-hosted standalone jobs still need to run the correction. Windows was verified locally with the chosen multi-configuration generator and an older MinGW compiler. The Ubuntu runner, its newer GCC version, and the historical Windows runner's original compiler were unavailable for local reproduction. Local MinGW lacks the sanitizer support checked by the original harness. The workflow keeps strict failure behavior for missing tools, test executables, or failed compilation, link, test, and package steps. The work remains unstaged and uncommitted on the feature branch.
