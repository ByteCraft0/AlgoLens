# AlgoLens — The Instrument Bench

**Visualize. Understand. Implement.**

AlgoLens (`v5.0.0`) is an open-source, interactive computer science and algorithms platform built with React, Vite, Tailwind CSS, Monaco Editor, Web Workers, WebAssembly, and Supabase.

## Verified Platform Inventory (`v5.0.0`)

- **184 Canonical Algorithms & 185 Workspaces** across 10 hubs: Sorting (25), Searching (20), Two Pointers (14), Sliding Window (15), Strings (15), Linked Structures (25), Trees (21), Hashing (4), Graphs (20), and Advanced Algorithms (25).
- **920 Native Implementations & 5 Standalone Libraries**: C99 (`libalgolens.a`), C++17 (`libalgolens_cpp.a`), Python 3 (`algolens`), Java 17 (`org.algolens`), and JavaScript ESM (`@algolens/native-js`).
- **10 WebAssembly Pilots** with automatic JavaScript fallback.
- **16 Interactive Laboratories**: 9 Comparison Labs, 3 Hardware Labs (Memory Layout, Stack & Heap, CPU Cache), and 4 Real-World Systems Labs (Trie Autocomplete, Dijkstra/A* Route Planner, Consistent Hashing Ring, LRU/FIFO Cache).
- **36 Hardware-Instrumented Algorithms** & **28 Dynamic Prediction-Supported Algorithms**.
- **636 Predefined Learning Challenges** in Practice Arena (`/practice`): 552 concept checks, 42 C debugging exercises, 10 complexity challenges, 6 standalone prediction challenges, 20 P05 systems-lab challenges, and 6 P06 race/stress-test challenges.
- **P06 Race & Stress-Test Arena (`/race`, `/stress-test`)**: Compare 2–6 compatible algorithms across Visual, Operation-Count, and Median/IQR Benchmark modes; run bounded size-scaling sweeps with independent correctness oracles and sanitized JSON/CSV exports.
- **P07 / P07.1 Developer Studio (`/code-studio`)**: VS Code-inspired multi-file IDE with Monaco Editor & Diff Editor, 920 importable curriculum implementations, 12 executable JS examples with Submit test evaluation, Practice Arena starter challenges, isolated Educational JS Subset AST interpreter & time-travel debugger, account-scoped local projects (with v1 draft migration), and the lazy-loaded **WebByte** inverted hanging mascot & cinematic web-shooting transition.

## Quick Start

```bash
npm install
cp .env.example .env.local   # Configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
npm run dev
```

## Verification & Testing

```bash
npm run lint          # ESLint (--max-warnings 0)
npm test              # Vitest unit & UI integration suite
npm run test:coverage # V8 coverage report
npm run build         # Production Vite build
npm run check:budgets # Bundle size & deferred-chunk isolation check
npm run test:wasm     # WASM execution & fallback tests
npm run verify:native # Native C/C++/JS/Python/Java verification
```

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [P06 Race & Stress-Test Report](docs/P06_RACE_STRESS_TEST_REPORT.md) & [Benchmark Methodology](docs/BENCHMARK_METHODOLOGY.md)
- [P07 Code Studio Report](docs/P07_LIVE_CODE_TIME_TRAVEL_REPORT.md), [P07.1 Developer Studio Report](docs/P07_1_DEVELOPER_STUDIO_REPORT.md), [Developer Studio Architecture](docs/DEVELOPER_STUDIO_ARCHITECTURE.md), [Mascot Motion System](docs/MASCOT_MOTION_SYSTEM.md) & [Security Model](docs/CODE_STUDIO_SECURITY_MODEL.md)
- [P08 Production Audit](docs/P08_PRODUCTION_AUDIT_REPORT.md) & [Security Review](docs/PRODUCTION_SECURITY_REVIEW.md)
- [P09 Deployment Guide](docs/PRODUCTION_DEPLOYMENT_GUIDE.md) & [Rollback Guide](docs/ROLLBACK_AND_RECOVERY_GUIDE.md)
- [v5.0.0 Release Notes](docs/releases/v5.0.0.md)

## Known Limitations

- **Code Studio Execution**: Executes only the documented Educational JS Subset in an isolated AST interpreter; C, C++, Python, and Java are source-viewing only in-browser.
- **CSS Bundle Size**: Main CSS is ~110.5 KiB raw (~18.2 KiB gzip) due to dual-theme (`dark` + `light`) Tailwind utilities.
- **Authentication**: Protected routes fail closed; public registration is disabled by default unless enabled in Supabase.

## Contributing & Security

- See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).
- Licensed under the [MIT License](LICENSE).
