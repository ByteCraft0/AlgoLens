# P06 — Race & Stress-Test Arena Report

## 1. Overview

The P06 Experimentation Subsystem (`src/experiment/`) adds two protected, lazy-loaded routes to AlgoLens v5.0.0:

- `/race` (`src/pages/RaceArenaPage.jsx`): Side-by-side Algorithm Race Arena supporting 2 to 6 compatible participants across Mode A (Visual Race), Mode B (Operation-Count Comparison), and Mode C (Measured Benchmark).
- `/stress-test` (`src/pages/StressTestPage.jsx`): Controlled local Stress-Test Arena sweeping increasing input sizes within documented browser-safe bounds.

## 2. Architecture

- `src/experiment/algorithmRegistry.js`: Reuses `SORTING_CATALOGUE` and `SEARCHING_CATALOGUE` with lazy adapter loaders (`lazySortingLoader.js`, `lazySearchingLoader.js`) and enforces domain/output-contract compatibility.
- `src/experiment/inputGenerators.js`: Deterministic 32-bit Mulberry32 PRNG (`createSeededRng`) with 12 array distributions, 6 searching configurations, 8 graph configurations, and 6 string configurations.
- `src/experiment/challengingInputs.js`: Educational explanations of adversarial/challenging distributions (e.g., Lomuto Quick Sort on sorted input, Insertion Sort on reverse-sorted input, Linear Search on absent target).
- `src/experiment/correctnessOracles.js`: Independent correctness oracles for sorting (order + multiset), searching (exact-match + boundary semantics), graph shortest path (reference Dijkstra), and string matching.
- `src/experiment/raceEngine.js`: Independent input cloning, sequential measured execution with warmup + seeded order rotation, median/IQR statistics, and IQR-overlap uncertainty detection.
- `src/experiment/stressTestEngine.js`: Non-visual isolated kernels with exact operation counters, linear/geometric size schedules, and time/size bounds.
- `src/experiment/experimentWorker.js` & `src/experiment/experimentWorkerClient.js`: Dedicated Web Worker execution with job IDs, stale-result protection, external timeout, and hard `worker.terminate()` cancellation.
- `src/experiment/experimentExport.js`: Sanitized JSON and CSV exports with spreadsheet formula injection protection (`sanitizeCsvCell`) and zero sensitive user fields.
- `src/experiment/experimentStorage.js`: Account-scoped local persistence (bounded to 20 records).
- `src/learning/banks/raceStressBank.js`: 6 distinct `p06-race-*` Practice Arena challenges.

## 3. Verification

- Tested in `src/tests/p06RaceAndStress.test.js` and `src/tests/p06P07UiAndRoutes.test.jsx`.
