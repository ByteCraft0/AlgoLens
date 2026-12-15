# P07.9 — Cross-Language Benchmark Laboratory Report

## Implemented Capabilities
1. **Route & Navigation**:
   - Lazy-loaded `/labs/cross-language-benchmark` (`CrossLanguageBenchmarkPage.jsx`), linked from Laboratories.
2. **Curated Benchmark Harnesses (`src/benchmark/benchmarkCatalog.js`)**:
   - Equivalent stdin/stdout implementations for `merge-sort`, `prefix-sum`, and `binary-search` across C99, C++17, Java 17 (TeaVM), Python 3.12, and Educational JS without modifying canonical educational sources.
3. **Fair Measurement Engine (`src/benchmark/benchmarkEngine.js`)**:
   - Runs enabled runtimes sequentially on identical seeded datasets.
   - Separates compilation duration, execution duration, and total elapsed duration.
   - Records warm-up and measured iterations separately and computes `min`, `max`, `mean`, `median`, `stdDev`, and `p95`.
   - Verifies output correctness against the expected oracle before reporting timing metrics; never fabricates timings for failed or mismatched runs.
   - Detects `visibilitychange` during runs and warns about browser throttling.
4. **Scaling Experiments, History & Export (`src/benchmark/benchmarkHistory.js`)**:
   - Bounded scaling experiments across safe input sizes, account-scoped local history (max 25 runs), and CSV/JSON export.
