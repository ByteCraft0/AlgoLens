# Performance Benchmark & Observability Guide (`P02.7`)

## 1. Local Performance Instrumentation (`src/utils/perfMonitor.js`)

AlgoLens includes zero-PII, bounded ring-buffer instrumentation (`MAX_PERF_ENTRIES = 100`) active only in development builds (`import.meta.env.DEV`) or when `globalThis.__ALGOLENS_PERF_DEBUG__ = true`:

- **`isPerfInstrumentationEnabled()`**: Guard returning `false` in normal production sessions (negligible overhead, zero storage or external network emission).
- **`measurePerfSync(name, fn, meta)`**: Records synchronous durations (used around `engine.loadAdapter` in `useVisualizationEngine.js`).
- **`recordPerfMetric(name, durationMs, meta)`**: Records async step durations (used around `loadNativeSource` in `SourceCodePanel.jsx`).
- **`getPerfSnapshot()` / `clearPerfMetrics()`**: Inspect or reset the local buffer in Vitest or DevTools.

## 2. Reproducing Bundle & Browser Benchmarks

### Prerequisites
- Node.js `v20+` (`npm install` already run)
- Local Google Chrome or Microsoft Edge for headless CDP audits (no external analytics services required)

### Step-by-Step Verification

1. **Build the Production Bundle:**
   ```bash
   npm run build
   ```
2. **Enforce Bundle Budgets:**
   ```bash
   npm run check:budgets
   ```
   Inspects `dist/index.html` and `dist/assets/` for entry JS (`<= 220 kB`), initial JS (`<= 400 kB` raw / `<= 110 kB` gzip), CSS size (`<= 85 kB` raw target), and confirms `monaco`, `supabase`, `wasm`, and workspace chunks do not leak into initial HTML.
3. **Run Headless Chrome CDP Production-Preview Audit:**
   ```bash
   npm run audit:perf
   ```
   Starts `vite preview --port 4181`, connects over Chrome DevTools Protocol, and reports:
   - Cold guest startup (`CacheDisabled = true` at `1440×900`): network request count, decoded/encoded JS & CSS sizes, FCP, LCP, CLS, long tasks, overflow, and deferred chunk isolation.
   - Warm startup (`1440×900`).
   - 12-route traversal across all 10 curriculum categories (`/library`, `/labs`, `/workspace/*`) + verification that Monaco (`monaco-*`) stays unloaded until the `Source` tab is activated.
   - Responsive viewport overflow check (`1920×1080`, `1440×900`, `768×1024`, `390×844`), light/dark theme toggle, and `prefers-reduced-motion` emulation.
   - Memory stability test: forces `HeapProfiler.collectGarbage`, navigates across 50 workspace transitions, forces GC again, and measures retained `JSHeapUsedSize` delta.

## 3. Automated P02 Regression Tests

```bash
npx vitest run src/tests/p02ArchitectureAndLifecycle.test.js src/tests/p02WorkerExecution.test.js src/tests/p02StorageSyncAndPerf.test.jsx
```
