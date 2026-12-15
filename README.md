<div align="center">
  <img src="public/algolens-icon.svg" alt="AlgoLens logo" width="96" />
  <h1>AlgoLens</h1>
  <p><strong>Visualize. Understand. Implement.</strong></p>
  <p>An open-source computer science learning platform for exploring algorithms, writing code, and experimenting with real-world systems.</p>

  ![Version](https://img.shields.io/badge/version-5.0.0-blue)
  [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
  ![Local tests](https://img.shields.io/badge/local%20tests-4089%20passed-brightgreen)
  ![Release status](https://img.shields.io/badge/release-in%20preparation-orange)

  [Screenshots](#screenshots) · [Features](#features) · [Getting started](#getting-started) · [Architecture](#architecture) · [Documentation](#documentation) · [Contributing](#contributing)
</div>

## Why AlgoLens?

Understanding an algorithm takes more than reading its implementation. AlgoLens brings together step-by-step visualization, executable examples, guided practice, memory simulation and reusable native libraries in one educational environment.

Follow an algorithm as it runs, inspect its state, compare approaches, and experiment with your own programs.

## Learning Beyond Visualization

AlgoLens encourages a deeper understanding of data structures and algorithms through three complementary approaches:

- **Visualize:** Observe algorithm behavior through step-by-step execution.
- **Understand:** Explore complexity, structural patterns, and the reasoning behind each operation.
- **Implement:** Study native implementations across C, C++, Python, Java, and JavaScript.

The project emphasizes understanding over memorization. Visualizations and complexity estimates support learning but do not replace formal correctness proofs or independent testing.

## At a glance

| Curriculum | Learning and engineering |
| --- | --- |
| 184 canonical algorithms | 1,004 unique learning challenges |
| 185 algorithm workspaces | 18 interactive laboratories |
| 920 educational implementations | 36 hardware-instrumented algorithms |
| 5 standalone language libraries | 10 WebAssembly pilots |

Version 5.0.0 is deployed at [AlgoLens](https://algolens-ezc.pages.dev) for existing authorized accounts. Official GitHub release preparation is in progress. Public registration remains closed.

## Screenshots

Actual development-build captures of AlgoLens v5.0.0. Account identifiers have been redacted.

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="AlgoLens dashboard with learning overview and calendar" width="100%" />
</p>

<p align="center"><strong>Personal learning dashboard</strong></p>

| Algorithm visualization | Developer Studio |
| :---: | :---: |
| [![Binary search during a comparison step](docs/screenshots/algorithm-visualizer.png)](docs/screenshots/algorithm-visualizer.png) | [![Multi-file JavaScript editor and output panel](docs/screenshots/developer-studio.png)](docs/screenshots/developer-studio.png) |
| **Memory and hardware simulation** | **Practice Arena** |
| [![Simulated memory telemetry and playback](docs/screenshots/memory-lab.png)](docs/screenshots/memory-lab.png) | [![Practice Arena challenge browser](docs/screenshots/practice-arena.png)](docs/screenshots/practice-arena.png) |

<p align="center">
  <img src="docs/screenshots/algorithm-race.png" alt="Algorithm Race Arena participant selection and benchmark configuration" width="100%" />
</p>

<p align="center"><strong>Algorithm Race Arena</strong></p>

## Features

| Area | Capabilities |
| --- | --- |
| Algorithm visualization | Deterministic step-by-step playback, source inspection and complexity analysis |
| Learning intelligence | Practice Arena, progressive hints, mastery tracking and revision scheduling |
| Memory and hardware | Simulated stack, heap, pointers and CPU caches |
| Systems laboratories | Autocomplete, route planning, consistent hashing and cache management |
| Experimentation | Algorithm races, size-scaling stress tests, operation counts and benchmark comparisons |
| Developer Studio | Multi-file projects, Monaco Editor, test cases, snippets, formatting, version history and diffs |
| Algorithm intelligence | Local complexity estimates, educational diagnostics, test generation and differential testing |
| Personal analytics | Account-scoped local activity metrics and export controls |
| Offline support | Installable PWA, selective caching and project recovery snapshots |
| Native libraries | Reusable implementations in C, C++, Python, Java and JavaScript |

## Algorithm catalog

| Category | Algorithms |
| --- | ---: |
| Sorting | 25 |
| Searching | 20 |
| Two pointers | 14 |
| Sliding window | 15 |
| Strings | 15 |
| Linked structures | 25 |
| Trees | 21 |
| Hashing | 4 |
| Graphs | 20 |
| Advanced algorithms | 25 |
| **Total** | **184** |

## Developer Studio

Write and organize programs in the browser without a remote compiler API. Supported runtimes load on demand, verify pinned assets and cache them locally.

| Language | Source and library support | Local development execution | Intended public execution |
| --- | --- | --- | --- |
| C99 | Yes | Yes | Yes |
| C++17 | Yes | Yes | Yes |
| Python 3 | Yes | Yes | Yes |
| JavaScript | Yes | Yes | Educational subset |
| Java | Yes | Yes | Disabled |

JavaScript uses a bounded educational AST interpreter with Run & Trace support, not a complete general-purpose JavaScript environment. C/C++ use a WebAssembly compiler and restricted WASI execution; Python uses Pyodide in an isolated sandbox. Java execution is limited to controlled local development because the WasmGC object heap does not have an enforceable browser byte ceiling.

Language and library availability does not imply complete standard-library or package compatibility. Browser execution consumes local device resources and is not an absolute resource-isolation guarantee.

## Interactive laboratories

- Nine algorithm comparison laboratories.
- Memory Layout, Stack & Heap, and CPU Cache laboratories.
- Trie Autocomplete Engine, Dijkstra & A* Route Planner, Consistent Hashing Ring, and LRU Cache & Memory Management.
- Custom Source-to-Visualization and Cross-Language Benchmark laboratories.

The separate Race and Stress-Test arenas provide compatible algorithm comparisons, bounded scaling experiments and exportable measurements. Browser timings are environment-dependent and should not be treated as universal performance rankings.

## Architecture

```mermaid
flowchart TD
    UI[React application] --> Core[Application shell and routing]
    Core --> Learn[Visualization and learning]
    Core --> Studio[Developer Studio]
    Core --> Account[Authentication and cloud sync]
    Learn --> Algorithms[Algorithm modules and simulation]
    Learn --> Workers[Workers and WASM pilots]
    Studio --> Runtime[Runtime manager and isolated execution]
    Runtime --> Cache[Verified runtime assets and local cache]
    Account --> Supabase[Supabase Auth, PostgreSQL and Storage]
    Learn --> Local[Account-scoped browser storage]
    Studio --> Local
    Sources[Educational native sources] --- Libraries[Five standalone libraries]
```

The diagram is a conceptual overview. See the [architecture documentation](docs/ARCHITECTURE.md) and [runtime security architecture](docs/P08_RUNTIME_SECURITY_ARCHITECTURE.md) for implementation details.

### Technology stack

| Layer | Technologies |
| --- | --- |
| Interface | React 18, Vite 6, Tailwind CSS, React Router, Lucide |
| Editor | Monaco Editor |
| Execution | Web Workers, WebAssembly, YoWASP, Pyodide, TeaVM (local Java only) |
| Backend | Supabase Auth, PostgreSQL, Row Level Security, Storage, Edge Functions |
| Quality | Vitest, Testing Library, ESLint, native verification and bundle budgets |

## Getting started

Use a supported Node.js version compatible with the project's dependencies (Node.js 22 LTS or a compatible newer version) and npm. Native library verification additionally requires the relevant language toolchains.

```bash
git clone https://github.com/ByteCraft0/AlgoLens.git
cd AlgoLens
npm ci
```

Create a local configuration file:

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

```bash
# Linux / macOS
cp .env.example .env.local
```

Configure your own Supabase project using [the setup guide](docs/SUPABASE_SETUP_GUIDE.md) and current [security review](docs/P08_SUPABASE_SECURITY_REVIEW.md). The application requires authentication for protected workspaces. Use your own authorized test account; public registration is closed for the initial release preparation.

Only public client configuration belongs in Vite environment variables. Never place service-role keys, database passwords or other server credentials in `VITE_*` variables or commit `.env.local`.

```bash
npm run dev
```

Open the local URL shown by Vite (normally `http://localhost:5173`). For production builds:

```bash
npm run build
npm run preview
```

A local preview is not a substitute for the required production HTTP security headers. See [hosting configuration](docs/P08_21_HOSTING_CONFIGURATION.md) before deploying.

## Standalone libraries

| Language | Directory | Library identity |
| --- | --- | --- |
| C99 | [`libraries/c`](libraries/c) | `libalgolens.a` |
| C++17 | [`libraries/cpp`](libraries/cpp) | `libalgolens_cpp.a` |
| Python | [`libraries/python`](libraries/python) | `algolens` |
| Java 17 | [`libraries/java`](libraries/java) | `org.algolens` |
| JavaScript ESM | [`libraries/javascript`](libraries/javascript) | `@algolens/native-js` |

These are repository library identities, not a claim of publication to external package registries. See the [native library API reference](docs/NATIVE_LIBRARY_API_REFERENCE.md) and [architecture](docs/NATIVE_LIBRARY_ARCHITECTURE.md) for usage and build guidance.

## Verification

```bash
npm run lint
npm test
npm run test:coverage
npm run build
npm run check:budgets
npm run test:wasm
npm run verify:native
```

Strict compiled WASM verification (`npm run test:wasm:strict`) requires Emscripten. Native verification requires the appropriate compilers, interpreters and build tools.

### Current release-candidate evidence (2026-12-15)

Verified locally on `feature/production-final-p06-p10`, working tree based on `893a068575e9cf0c11f993006a0b17c8824c9900`. These are pre-publication results, not hosted CI or production certification.

| Verification | Recorded result |
|---|---|
| Automated regression | 4,089/4,089 tests, 197/197 suites |
| Coverage | Statements 87.80%; branches 80.09%; functions 84.79%; lines 89.23% |
| Native education | 5,481/5,481 cases; 920 implementations; 184 canonical C hashes |
| Standalone libraries | Five passed; C/C++ Debug and Release; Python wheel and JS tarball isolated consumers passed |
| Browser runtimes | Chrome and Edge 23/23 each, isolated local profiles |
| Local performance | Cold FCP 80 ms, LCP 124 ms, CLS 0; no recorded console/page errors; five viewports without overflow |
| Bundle budgets | Main JS 135.82 KiB; core JS 316.54 KiB raw / 95.68 KiB gzip; CSS 116.27 KiB raw; enforced budgets passed |
| Dependency audits | Zero findings at Batch 4 audit; lint and build passed |
| Credential screening | 2,233 text files, zero candidates; six PNGs and one WASM binary excluded |
| Owner acceptance | General local functionality and live login, OTP, recovery, account isolation and cloud sync reported working; mascot preference restored |

Coverage targets (90% statements, 85% branches, 85% functions, 90% lines) remain maintenance objectives; owner accepted the shortfall. The old 85 KiB CSS aspiration is not an enforced release budget. Runtime Manager React test warnings remain. The local performance harness uses mocked authentication, not field performance or live backend security evidence.

Public signup is closed. Java execution remains local-development only; C/C++ compiler host memory and peak runtime download memory are documented limitations. These local results predate the successful hosted CI and initial Cloudflare deployment. Official GitHub release publication remains pending. Historical isolated backend deletion and RLS verification passed; deployed function bytes, actual production response headers, public email capacity, privacy/eligibility and third-party redistribution obligations remain unverified or pending. Do not run destructive tests against existing user accounts.

## Documentation

| Topic | Reference |
| --- | --- |
| Application architecture | [Architecture overview](docs/ARCHITECTURE.md) |
| Algorithm contributions | [Integration guide](docs/ALGORITHM_INTEGRATION_GUIDE.md) |
| Visualization | [Visualization engine](docs/VISUALIZATION_ENGINE.md) |
| Developer Studio | [Studio architecture](docs/DEVELOPER_STUDIO_ARCHITECTURE.md) |
| Local execution | [Execution architecture](docs/LOCAL_EXECUTION_ARCHITECTURE.md) |
| Learning | [Challenge architecture](docs/LEARNING_CHALLENGE_ARCHITECTURE.md) |
| Benchmarking | [Benchmark methodology](docs/BENCHMARK_METHODOLOGY.md) |
| Native libraries | [API reference](docs/NATIVE_LIBRARY_API_REFERENCE.md) |
| Backend setup | [Supabase setup](docs/SUPABASE_SETUP_GUIDE.md) |
| Security | [Runtime security](docs/P08_RUNTIME_SECURITY_ARCHITECTURE.md) |
| Release configuration | [Final configuration report](docs/P08_21_FINAL_RELEASE_CONFIGURATION_REPORT.md) |
| Hosting | [Hosting configuration](docs/P08_21_HOSTING_CONFIGURATION.md) |
| Release history | [Changelog](CHANGELOG.md) · [v5.0.0 draft notes](docs/releases/v5.0.0.md) |

Historical phase reports remain in `docs/`; current release gates take precedence where older reports differ.

## Security and privacy

AlgoLens uses email authentication, account-scoped data and server-side ownership policies. Supported runtime assets are integrity checked, and code execution is designed to take place on the user's device. Runtime downloads and cloud synchronization involve external services.

Public signup remains closed pending privacy, eligibility and email-delivery review. Initial hosting, deployed document headers, hosted CI and owner-reported functional acceptance passed. Official release publication remains pending. Enforced bundle budgets passed; the original CSS aspiration and coverage targets remain maintenance objectives.

For security reporting, see [SECURITY.md](SECURITY.md). For privacy or account support, contact [algolens.5.0@gmail.com](mailto:algolens.5.0@gmail.com). Do not include passwords, tokens or private user data in reports.

## Contributing

Contributions to algorithm correctness, educational explanations, accessibility, testing and documentation are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) before submitting changes.

Preserve deterministic algorithm behavior, add regression tests, and avoid changing canonical implementations without appropriate review.

## License

AlgoLens is licensed under the [MIT License](LICENSE). Third-party components and runtime distributions retain their respective licenses; see [third-party notices](THIRD_PARTY_NOTICES.md) and [runtime licenses](docs/RUNTIME_LICENSES.md).

<div align="center">
  <strong>AlgoLens — Visualize. Understand. Implement.</strong>
</div>
