# Standalone native libraries — v5.0.0

184 algorithms per language, 920 educational sources and 920 public APIs in the recorded inventory. Libraries are independent of React and the browser runtime. The contract and fixture inventory lives in `libraries/contracts/`. C and C++ use build-time isolation and narrow adaptations, Python and JS use wrappers/imports, Java stages packaged sources. Historical reuse details are recorded in [Phase 02.2.2](PHASE_02_2_2_NATIVE_LIBRARIES_REPORT.md). Do not assume all APIs have identical ownership or error rules; consult the contract and API reference.

| Language | Location | Build/import guide |
|---|---|---|
| C99 | `libraries/c` | [CMake/static library](../libraries/c/README.md) |
| C++17 | `libraries/cpp` | [CMake/static library](../libraries/cpp/README.md) |
| Python 3 | `libraries/python` | [Python package](../libraries/python/README.md) |
| Java 17 | `libraries/java` | [JDK/JAR](../libraries/java/README.md) |
| JS ESM | `libraries/javascript` | [ES module package](../libraries/javascript/README.md) |

See [API reference](NATIVE_LIBRARY_API_REFERENCE.md) for signatures and domains. Build from source following each guide; no registry publication is implied. Java standalone library availability is independent of the browser Java restriction.

```sh
npm run test:libraries
npm run verify:native
npm run benchmark:native
```

Prior native verification recorded 5,481 educational cases and five standalone libraries; this documentation update does not rerun them. Browser frame limits do not define standalone API bounds.
