# P06 Benchmark Methodology & Resource Limits

## 1. Fair Comparison Rules

1. **Independent Input Copies**: `cloneExperimentInput` creates a fresh copy for each participant so no algorithm can mutate another participant's array.
2. **Compatibility Validation**: Algorithms are only raced within compatible problem domains and output contracts (e.g., Sorting vs Sorting; Exact-Match Searching vs Exact-Match Searching; Boundary Searching vs Boundary Searching).
3. **Trace vs Timing Separation**: Visual trace generation and correctness oracle verification run in Phase 1; measured timing runs sequentially in Phase 2 with configurable warmup iterations and seeded execution-order rotation.
4. **Statistical Reporting**: Reports `min`, `Q1`, `median`, `Q3`, `IQR`, and `max`. When top participants have overlapping IQRs or sub-0.05 ms median difference, the arena marks the winner as inconclusive rather than claiming a false winner.
5. **Unsupported Metrics**: Operation metrics not emitted by an algorithm adapter remain `null` and display as `N/A`.

## 2. Browser-Safe Resource Bounds

| Bound | Value | Purpose |
| --- | --- | --- |
| `MAX_VISUAL_ARRAY_SIZE` | 50 | Preserves clear visual bar/cell rendering |
| `MAX_STRESS_ARRAY_SIZE` | 2500 | Upper bound for $O(n \log n)$ / $O(n)$ stress sweeps |
| `MAX_QUADRATIC_STRESS_SIZE` | 1200 | Prevents $O(n^2)$ browser hangs |
| `MAX_REPETITIONS` | 25 | Bounds benchmark sweep duration |
| `MAX_TRACE_FRAMES` | 4000 | Bounds memory retained per visual trace |
| Worker Job Timeout | 12000 ms (Race) / `maxDurationMs + 4000 ms` (Stress) | External controller calls `worker.terminate()` |

## 3. Known Measurement Limitations

- Browser `performance.now()` resolution is intentionally coarsened (typically 5 µs to 1 ms depending on browser/isolation) for Spectre mitigation.
- JavaScript JIT warm-up and garbage collection introduce sub-millisecond variance.
- Adapter trace-generation benchmarks include JS frame-object allocation; Stress-Test Arena uses isolated non-visual JS kernels for cleaner scaling sweeps.
