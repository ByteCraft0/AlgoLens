import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Play,
  Square,
  Download,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  ARRAY_DISTRIBUTIONS,
  EXPERIMENT_BOUNDS,
  SEARCH_CONFIGURATIONS,
} from '../experiment/inputGenerators.js';
import { STRESS_SUPPORTED_ALGORITHMS } from '../experiment/stressTestEngine.js';
import { createExperimentWorkerClient } from '../experiment/experimentWorkerClient.js';
import { buildExperimentCsvExport, buildExperimentJsonExport } from '../experiment/experimentExport.js';
import { saveExperimentSummary } from '../experiment/experimentStorage.js';

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function ScalingSvgChart({ rows, metricKey, label, useLogScale }) {
  const width = 560;
  const height = 220;
  const pad = 36;

  const points = useMemo(() => {
    if (!rows?.length) return [];
    return rows.map((r) => {
      const rawY = metricKey === 'time' ? r.timing.median : r.comparisons ?? 0;
      const yVal = useLogScale ? Math.log10(Math.max(0.001, rawY + 1)) : rawY;
      return { x: r.size, y: yVal, rawY };
    });
  }, [rows, metricKey, useLogScale]);

  if (points.length === 0) return null;

  const minX = Math.min(...points.map((p) => p.x));
  const maxX = Math.max(minX + 1, ...points.map((p) => p.x));
  const maxY = Math.max(0.001, ...points.map((p) => p.y));

  const mapX = (x) => pad + ((x - minX) / (maxX - minX)) * (width - pad * 2);
  const mapY = (y) => height - pad - (y / maxY) * (height - pad * 2);

  const polyline = points.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[#E6EDF3] light:text-slate-900">{label}</span>
        <span className="font-mono text-[#8B949E] light:text-slate-600">
          {useLogScale ? 'Log10 Y-axis' : 'Linear Y-axis'}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 overflow-visible" role="img" aria-label={label}>
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#30363D" strokeWidth="1" />
        <line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="#30363D" strokeWidth="1" />
        <polyline fill="none" stroke="#22D3EE" strokeWidth="2.5" points={polyline} />
        {points.map((p, idx) => (
          <circle key={idx} cx={mapX(p.x)} cy={mapY(p.y)} r="4" fill="#22D3EE">
            <title>{`n=${p.x}: ${p.rawY}`}</title>
          </circle>
        ))}
        <text x={pad} y={height - 10} fontSize="10" fill="#8B949E">
          n={minX}
        </text>
        <text x={width - pad - 32} y={height - 10} fontSize="10" fill="#8B949E">
          n={maxX}
        </text>
      </svg>
    </div>
  );
}

export function StressTestPage() {
  const [algorithmId, setAlgorithmId] = useState('merge-sort');
  const [distribution, setDistribution] = useState('uniform-random');
  const [minSize, setMinSize] = useState(20);
  const [maxSize, setMaxSize] = useState(600);
  const [stepStrategy, setStepStrategy] = useState('geometric');
  const [repetitions, setRepetitions] = useState(5);
  const [seed, setSeed] = useState(42);
  const [maxDurationMs] = useState(4000);
  const [useLogScale, setUseLogScale] = useState(false);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);

  const workerClientRef = useRef(null);
  useEffect(() => {
    workerClientRef.current = createExperimentWorkerClient();
    return () => {
      workerClientRef.current?.dispose();
      workerClientRef.current = null;
    };
  }, []);

  const selectedDescriptor = useMemo(
    () => STRESS_SUPPORTED_ALGORITHMS.find((a) => a.id === algorithmId) || STRESS_SUPPORTED_ALGORITHMS[0],
    [algorithmId]
  );

  const maxAllowedForAlgo = selectedDescriptor.quadratic
    ? EXPERIMENT_BOUNDS.MAX_QUADRATIC_STRESS_SIZE
    : EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE;

  const distOptions = selectedDescriptor.domain === 'searching' ? SEARCH_CONFIGURATIONS : ARRAY_DISTRIBUTIONS;

  const handleAlgorithmChange = (nextId) => {
    setAlgorithmId(nextId);
    const nextDesc = STRESS_SUPPORTED_ALGORITHMS.find((a) => a.id === nextId);
    if (nextDesc?.domain === 'searching') {
      setDistribution('target-absent');
    } else if (selectedDescriptor.domain === 'searching') {
      setDistribution('uniform-random');
    }
  };

  const handleRunStressTest = async () => {
    if (running) return;
    setRunning(true);
    setError(null);
    setProgress({ completed: 0, total: 6, currentSize: minSize });

    try {
      const result = await workerClientRef.current.runStressTest(
        {
          algorithmId,
          distribution,
          minSize: Number(minSize) || 20,
          maxSize: Math.min(maxAllowedForAlgo, Number(maxSize) || 600),
          stepStrategy,
          points: 6,
          repetitions: Number(repetitions) || 5,
          seed: Number(seed) || 42,
          maxDurationMs: Number(maxDurationMs) || 4000,
        },
        {
          timeoutMs: (Number(maxDurationMs) || 4000) + 4000,
          onProgress: (p) => setProgress(p),
        }
      );

      setReport(result);
      saveExperimentSummary({
        kind: 'stress-test',
        title: `Stress Test: ${result.algorithmName}`,
        domain: result.domain,
        distribution: result.distribution,
        algorithmIds: [result.algorithmId],
        summary: `${result.rows.length} size steps • ${result.failedRuns} failed oracle checks`,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Stress test failed.');
      }
    } finally {
      setRunning(false);
    }
  };

  const handleCancel = () => {
    workerClientRef.current?.cancelAll();
    setRunning(false);
  };

  const handleExportJson = () => {
    if (!report) return;
    const json = buildExperimentJsonExport({
      kind: 'stress-test',
      algorithmIds: [report.algorithmId],
      distribution: report.distribution,
      seed: report.seed,
      inputSizes: report.rows.map((r) => r.size),
      repetitions: report.repetitions,
      methodology: `Non-visual isolated kernel sweep (${stepStrategy} stepping) with independent oracle verification.`,
      results: report.rows,
      environment: report.environment,
    });
    downloadTextFile(`algolens-stress-${report.algorithmId}-seed-${report.seed}.json`, json, 'application/json');
  };

  const handleExportCsv = () => {
    if (!report) return;
    const headers = ['size', 'seed', 'oracle_passed', 'comparisons', 'writes', 'swaps', 'median_ms', 'iqr_ms'];
    const rows = report.rows.map((r) => [
      r.size,
      r.seed,
      r.oracle.passed ? 'PASS' : 'FAIL',
      r.comparisons ?? 'N/A',
      r.writes ?? 'N/A',
      r.swaps ?? 'N/A',
      r.timing.median,
      r.timing.iqr,
    ]);
    const csv = buildExperimentCsvExport({ headers, rows });
    downloadTextFile(`algolens-stress-${report.algorithmId}-seed-${report.seed}.csv`, csv, 'text/csv');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <header className="border-b border-[#30363D] light:border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400 light:text-amber-700">
            <Activity className="w-4 h-4" />
            <span>P06 Controlled Local Scaling Lab</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Stress-Test Arena
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 max-w-3xl">
            Sweep increasing input sizes within browser-safe bounds, verify every output with an independent correctness oracle, and analyze operation & timing scaling.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {report && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </>
          )}
          {running ? (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Cancel Sweep</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunStressTest}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Stress Test</span>
            </button>
          )}
        </div>
      </header>

      {/* Controls */}
      <section className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-[#8B949E] light:text-slate-600 block">Algorithm</span>
          <select
            value={algorithmId}
            onChange={(e) => handleAlgorithmChange(e.target.value)}
            className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-[#E6EDF3] light:text-slate-900"
          >
            {STRESS_SUPPORTED_ALGORITHMS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.complexity})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[#8B949E] light:text-slate-600 block">Input Distribution</span>
          <select
            value={distribution}
            onChange={(e) => setDistribution(e.target.value)}
            className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-[#E6EDF3] light:text-slate-900"
          >
            {distOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[#8B949E] light:text-slate-600 block">Min Size</span>
            <input
              type="number"
              min={2}
              max={maxAllowedForAlgo}
              value={minSize}
              onChange={(e) => setMinSize(Number(e.target.value))}
              className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1.5 text-[#E6EDF3] light:text-slate-900"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#8B949E] light:text-slate-600 block">Max (≤{maxAllowedForAlgo})</span>
            <input
              type="number"
              min={10}
              max={maxAllowedForAlgo}
              value={maxSize}
              onChange={(e) => setMaxSize(Number(e.target.value))}
              className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1.5 text-[#E6EDF3] light:text-slate-900"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[#8B949E] light:text-slate-600 block">Step</span>
            <select
              value={stepStrategy}
              onChange={(e) => setStepStrategy(e.target.value)}
              className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-1.5 py-1.5 text-[#E6EDF3] light:text-slate-900"
            >
              <option value="geometric">Geo</option>
              <option value="linear">Lin</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[#8B949E] light:text-slate-600 block">Reps</span>
            <input
              type="number"
              min={1}
              max={EXPERIMENT_BOUNDS.MAX_REPETITIONS}
              value={repetitions}
              onChange={(e) => setRepetitions(Number(e.target.value))}
              className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1.5 text-[#E6EDF3] light:text-slate-900"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#8B949E] light:text-slate-600 block">Seed</span>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1.5 text-[#E6EDF3] light:text-slate-900"
            />
          </label>
        </div>
      </section>

      {running && progress && (
        <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3 text-xs text-cyan-200 light:text-cyan-900 flex items-center justify-between">
          <span>
            Executing stress sweep: step {progress.completed} / {progress.total} (n = {progress.currentSize})
          </span>
          <span className="font-mono">Timeout limit: {maxDurationMs} ms</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 light:text-rose-900">
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              {report.allPassed ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 light:text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  All {report.rows.length} size steps passed correctness oracle
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 light:text-amber-800 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {report.abortedReason || `${report.failedRuns} step(s) failed oracle verification`}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setUseLogScale((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-mono text-[#E6EDF3] light:text-slate-800"
            >
              Toggle Axis: {useLogScale ? 'Logarithmic' : 'Linear'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ScalingSvgChart
              rows={report.rows}
              metricKey="comparisons"
              label="Input Size (n) vs Comparisons"
              useLogScale={useLogScale}
            />
            <ScalingSvgChart
              rows={report.rows}
              metricKey="time"
              label="Input Size (n) vs Median Time (ms)"
              useLogScale={useLogScale}
            />
          </div>

          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-600 font-mono">
                <tr>
                  <th className="px-4 py-3">Size (n)</th>
                  <th className="px-4 py-3">Seed</th>
                  <th className="px-4 py-3">Oracle</th>
                  <th className="px-4 py-3">Comparisons</th>
                  <th className="px-4 py-3">Writes</th>
                  <th className="px-4 py-3">Median (ms)</th>
                  <th className="px-4 py-3">IQR (ms)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D] light:divide-slate-200">
                {report.rows.map((r) => (
                  <tr key={r.size}>
                    <td className="px-4 py-2.5 font-mono font-semibold">{r.size}</td>
                    <td className="px-4 py-2.5 font-mono">{r.seed}</td>
                    <td className="px-4 py-2.5">
                      {r.oracle.passed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400">
                          <XCircle className="w-3.5 h-3.5" /> {r.oracle.violatedInvariant}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">{r.comparisons ?? 'N/A'}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">{r.writes ?? 'N/A'}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">{r.timing.median}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">{r.timing.iqr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default StressTestPage;
