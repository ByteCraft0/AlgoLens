import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Download,
  History,
  Play,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import { createExecutionController } from '../../execution/executionController.js';
import { getLanguageCapabilities } from '../../execution/languageCapabilities.js';
import { BENCHMARK_ALGORITHMS, getBenchmarkAlgorithmById } from '../../benchmark/benchmarkCatalog.js';
import { runCrossLanguageBenchmark } from '../../benchmark/benchmarkEngine.js';
import {
  deleteBenchmarkHistoryItem,
  exportBenchmarkCsv,
  exportBenchmarkJson,
  listBenchmarkHistory,
  saveBenchmarkResult,
} from '../../benchmark/benchmarkHistory.js';
import { ANALYTICS_EVENT_TYPES, recordAnalyticsEvent } from '../../analytics/analyticsStorage.js';

const ALL_LANGS = ['js-subset', 'python', 'c', 'cpp', 'java'];

export default function CrossLanguageBenchmarkPage() {
  const [algoId, setAlgoId] = useState(BENCHMARK_ALGORITHMS[0].id);
  const [size, setSize] = useState(500);
  const [distribution, setDistribution] = useState('random');
  const [seed, setSeed] = useState(42);
  const [warmupRuns, setWarmupRuns] = useState(1);
  const [measuredRuns, setMeasuredRuns] = useState(3);
  const [enabledLangs, setEnabledLangs] = useState(['js-subset', 'python']);
  const [runtimeStates, setRuntimeStates] = useState({});
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [currentResult, setCurrentResult] = useState(null);
  const [scalingResults, setScalingResults] = useState([]);
  const [metric, setMetric] = useState('execMean'); // 'execMean' | 'compileMean' | 'totalMean'
  const [visibilityWarned, setVisibilityWarned] = useState(false);
  const [history, setHistory] = useState(() => listBenchmarkHistory());

  const ctrlRef = useRef(null);
  const operationRef = useRef(null);
  const [cancelling, setCancelling] = useState(false);
  const [runError, setRunError] = useState('');
  const [scalingConfig, setScalingConfig] = useState(null);

  useEffect(() => {
    const ctrl = createExecutionController();
    ctrlRef.current = ctrl;
    const rm = ctrl.getRuntimeManager();
    const unsub = rm.subscribe(setRuntimeStates);
    rm.refreshAll().catch(() => {});
    return () => {
      if (operationRef.current?.controller === ctrl) {
        operationRef.current.cancelled = true;
        operationRef.current = null;
      }
      ctrlRef.current = null;
      unsub();
      ctrl.dispose();
    };
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (running && document.visibilityState === 'hidden') {
        setVisibilityWarned(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [running]);

  const capabilities = useMemo(() => getLanguageCapabilities({ runtimeStates }), [runtimeStates]);
  const algorithm = useMemo(() => getBenchmarkAlgorithmById(algoId), [algoId]);

  const toggleLang = (id) => {
    setEnabledLangs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const runBenchmark = async (scaling) => {
    const controller = ctrlRef.current;
    if (!controller || operationRef.current || enabledLangs.length === 0) return;
    if (
      !algorithm ||
      !Number.isInteger(size) || size < 10 || size > 5000 ||
      !Number.isSafeInteger(seed) ||
      !Number.isInteger(warmupRuns) || warmupRuns < 0 || warmupRuns > 3 ||
      !Number.isInteger(measuredRuns) || measuredRuns < 1 || measuredRuns > 10
    ) {
      setRunError('Enter valid benchmark settings: size 10–5000, integer seed, warmup 0–3, measured 1–10.');
      return;
    }

    const owner = { controller, cancelled: false };
    operationRef.current = owner;
    const owns = () => operationRef.current === owner &&
      ctrlRef.current === controller;
    const active = () => owns() && !owner.cancelled;
    const languages = [...enabledLangs];

    setRunError('');
    setVisibilityWarned(false);
    setCancelling(false);
    setRunning(true);
    setProgress(null);
    setCurrentResult(null);
    setScalingResults([]);
    setScalingConfig(scaling ? {
      languages,
      complexity: algorithm.theoreticalComplexity,
    } : null);

    try {
      const collected = [];
      for (const n of scaling ? algorithm.safeSizes : [size]) {
        if (!active()) break;
        const res = await runCrossLanguageBenchmark({
          controller,
          algorithm,
          languages,
          size: n,
          distribution,
          seed,
          warmupRuns: scaling ? 1 : warmupRuns,
          measuredRuns: scaling ? 2 : measuredRuns,
          isCancelled: () => !active(),
          onProgress: value => {
            if (active()) setProgress(value);
          },
        });

        if (!active()) break;
        if (!res || !Array.isArray(res.results) || !res.dataset) {
          throw new Error('Incomplete benchmark result.');
        }
        collected.push(res);
        if (scaling) setScalingResults([...collected]);
        setCurrentResult(res);

        if (!scaling) {
          recordAnalyticsEvent({
            id: res.id,
            type: ANALYTICS_EVENT_TYPES.BENCHMARK_COMPLETED,
            algorithmId: res.algorithmId,
            status: 'ok',
          });
        }
      }
    } catch {
      if (active()) setRunError('Benchmark failed. Review runtime availability and try again.');
    } finally {
      if (owns()) {
        operationRef.current = null;
        setRunning(false);
        setCancelling(false);
        setProgress(null);
      }
    }
  };

  const handleCancel = () => {
    const owner = operationRef.current;
    if (!owner || owner.cancelled) return;
    owner.cancelled = true;
    setCancelling(true);
    setProgress(null);
    try {
      Promise.resolve(owner.controller.cancel()).catch(() => {
        if (operationRef.current === owner) {
          setRunError('Cancellation could not be confirmed. Waiting for the active benchmark to settle.');
        }
      });
    } catch {
      if (operationRef.current === owner) {
        setRunError('Cancellation could not be confirmed. Waiting for the active benchmark to settle.');
      }
    }
  };

  const downloadText = (filename, content, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getMetricValue = (r) => {
    if (metric === 'compileMean') return r.compileStats?.mean ?? null;
    if (metric === 'totalMean') return r.totalStats?.mean ?? null;
    return r.execStats?.mean ?? null;
  };

  const maxBar = useMemo(() => {
    if (!currentResult?.results) return 1;
    const vals = currentResult.results
      .map((r) =>
        metric === 'compileMean'
          ? r.compileStats?.mean ?? null
          : metric === 'totalMean'
            ? r.totalStats?.mean ?? null
            : r.execStats?.mean ?? null
      )
      .filter((v) => typeof v === 'number');
    return Math.max(1, ...vals);
  }, [currentResult, metric]);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/labs" className="inline-flex items-center gap-1 text-cyan-400 hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Laboratories</span>
          </Link>
          <h1 className="text-xl font-bold text-[#E6EDF3] light:text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <span>Cross-Language Benchmark Laboratory</span>
          </h1>
          <p className="text-[#8B949E]">
            Measures specific AlgoLens browser runtimes sequentially on identical seeded inputs. Compilation and execution durations are reported separately.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {running ? (
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelling}
              className="px-3.5 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-500 font-semibold flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" />
              <span>{cancelling ? 'Cancelling Benchmark…' : 'Cancel Benchmark'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={enabledLangs.length === 0}
                onClick={() => runBenchmark(false)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 font-semibold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Benchmark</span>
              </button>
              <button
                type="button"
                disabled={enabledLangs.length === 0}
                onClick={() => runBenchmark(true)}
                className="px-3.5 py-2 rounded-lg bg-cyan-700 text-white hover:bg-cyan-600 disabled:opacity-40 font-semibold"
              >
                Scaling Experiment
              </button>
            </>
          )}
        </div>
      </div>

      {runError && <div role="alert" className="text-rose-400">{runError}</div>}

      {/* Configuration */}
      <fieldset disabled={running} className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="space-y-1">
            <span className="text-[#8B949E]">Algorithm</span>
            <select
              value={algoId}
              onChange={(e) => setAlgoId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
            >
              {BENCHMARK_ALGORITHMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.theoreticalComplexity})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#8B949E]">Input Size (max 5,000)</span>
            <input
              type="number"
              min={10}
              max={5000}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#8B949E]">Distribution</span>
            <select
              value={distribution}
              onChange={(e) => setDistribution(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
            >
              <option value="random">Random</option>
              <option value="sorted">Sorted</option>
              <option value="reverse-sorted">Reverse Sorted</option>
              <option value="nearly-sorted">Nearly Sorted</option>
              <option value="duplicate-heavy">Duplicate-Heavy</option>
              <option value="uniform">Uniform</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#8B949E]">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[#8B949E]">Warmup</span>
              <input
                type="number"
                min={0}
                max={3}
                value={warmupRuns}
                onChange={(e) => setWarmupRuns(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#8B949E]">Measured</span>
              <input
                type="number"
                min={1}
                max={10}
                value={measuredRuns}
                onChange={(e) => setMeasuredRuns(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#30363D] light:border-slate-200">
          <span className="text-[#8B949E] mr-1">Enabled Runtimes:</span>
          {ALL_LANGS.map((id) => {
            const cap = capabilities[id];
            const active = enabledLangs.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleLang(id)}
                className={`px-2.5 py-1 rounded-full border font-medium ${
                  active
                    ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300 light:text-cyan-800'
                    : 'bg-[#0D1117] light:bg-slate-100 border-[#30363D] light:border-slate-300 text-[#8B949E]'
                }`}
              >
                {cap?.name || id} {cap?.executable ? '' : '(Install Req.)'}
              </button>
            );
          })}
        </div>
      </fieldset>

      {progress && (
        <div className="p-3 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 light:text-cyan-900">
          Running <strong>{progress.languageId}</strong> — {progress.phase} iteration {progress.iteration}/{progress.totalIterations}...
        </div>
      )}

      {visibilityWarned && (
        <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-200 light:text-amber-900">
          Browser tab lost visibility during measurement; background tab throttling may affect timing accuracy.
        </div>
      )}

      {currentResult && (
        <div className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
                {currentResult.algorithmName} — n={currentResult.dataset.size} ({currentResult.dataset.distribution}, seed {currentResult.dataset.seed})
              </h2>
              <p className="text-[#8B949E]">
                Theoretical: {currentResult.theoreticalComplexity} • Warmup: {currentResult.warmupRuns} • Measured: {currentResult.measuredRuns}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Chart Metric"
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300"
              >
                <option value="execMean">Execution Mean (ms)</option>
                <option value="compileMean">Compilation Mean (ms)</option>
                <option value="totalMean">Total Elapsed Mean (ms)</option>
              </select>
              <button
                type="button"
                onClick={() => setHistory(saveBenchmarkResult(currentResult))}
                className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 hover:border-cyan-500/60 flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => downloadText(`${currentResult.algorithmId}.csv`, exportBenchmarkCsv(currentResult), 'text/csv')}
                className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 hover:border-cyan-500/60 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => downloadText(`${currentResult.algorithmId}.json`, exportBenchmarkJson(currentResult), 'application/json')}
                className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 hover:border-cyan-500/60 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* Bar Chart */}
          <div className="space-y-2" role="region" aria-label="Benchmark Duration Comparison Chart">
            {currentResult.results.map((r) => {
              const val = getMetricValue(r);
              const pct = typeof val === 'number' ? Math.max(4, Math.round((val / maxBar) * 100)) : 0;
              return (
                <div key={r.languageId} className="space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span>{capabilities[r.languageId]?.name || r.languageId}</span>
                    <span>
                      {typeof val === 'number' ? `${val} ms` : r.error || r.status}
                    </span>
                  </div>
                  <div className="h-3 rounded bg-[#0D1117] light:bg-slate-100 overflow-hidden">
                    {typeof val === 'number' && (
                      <div
                        className="h-full bg-cyan-500 rounded"
                        style={{ width: `${pct}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className="border-b border-[#30363D] light:border-slate-200 text-[#8B949E]">
                  <th className="py-2 pr-3">Runtime</th>
                  <th className="py-2 pr-3">Correctness</th>
                  <th className="py-2 pr-3">Compile Mean</th>
                  <th className="py-2 pr-3">Exec Mean</th>
                  <th className="py-2 pr-3">Exec Median</th>
                  <th className="py-2 pr-3">Min / Max</th>
                  <th className="py-2 pr-3">StdDev</th>
                </tr>
              </thead>
              <tbody>
                {currentResult.results.map((r) => (
                  <tr key={r.languageId} className="border-b border-[#212830] light:border-slate-100">
                    <td className="py-2 pr-3 font-semibold">{capabilities[r.languageId]?.name || r.languageId}</td>
                    <td className="py-2 pr-3">
                      <span className={r.correctness === 'passed' ? 'text-emerald-400' : 'text-rose-400'}>
                        {r.correctness}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{r.compileStats?.mean ?? 'N/A'} ms</td>
                    <td className="py-2 pr-3">{r.execStats?.mean ?? 'N/A'} ms</td>
                    <td className="py-2 pr-3">{r.execStats?.median ?? 'N/A'} ms</td>
                    <td className="py-2 pr-3">
                      {r.execStats ? `${r.execStats.min} / ${r.execStats.max} ms` : 'N/A'}
                    </td>
                    <td className="py-2 pr-3">{r.execStats?.stdDev ?? 'N/A'} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {scalingResults.length > 0 && (
        <div className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-2">
          <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
            Scaling Experiment Results ({scalingConfig?.complexity})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="border-b border-[#30363D] text-[#8B949E]">
                  <th className="py-1.5 pr-3">Input Size (n)</th>
                  {(scalingConfig?.languages || []).map((l) => (
                    <th key={l} className="py-1.5 pr-3">{l} (exec mean ms)</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scalingResults.map((sr) => (
                  <tr key={sr.dataset.size} className="border-b border-[#212830]">
                    <td className="py-1.5 pr-3 font-semibold">{sr.dataset.size}</td>
                    {(scalingConfig?.languages || []).map((l) => {
                      const match = sr.results.find((r) => r.languageId === l);
                      return <td key={l} className="py-1.5 pr-3">{match?.execStats?.mean ?? 'N/A'}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Saved History */}
      <div className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-2">
        <div className="flex items-center gap-2 font-semibold text-[#E6EDF3] light:text-slate-900">
          <History className="w-4 h-4 text-cyan-400" />
          <span>Saved Benchmark History ({history.length})</span>
        </div>
        {history.length === 0 ? (
          <p className="text-[#8B949E]">No saved benchmark runs yet.</p>
        ) : (
          <div className="space-y-1.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="p-2 rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  disabled={running}
                  onClick={() => setCurrentResult(item)}
                  className="text-left hover:underline font-medium"
                >
                  {item.label} — {new Date(item.timestamp).toLocaleString()}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.label}`}
                  onClick={() => setHistory(deleteBenchmarkHistoryItem(item.id))}
                  className="p-1 text-[#8B949E] hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
