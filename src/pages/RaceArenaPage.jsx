import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Flag,
  BarChart3,
  Timer,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Download,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  RACE_DOMAINS,
  getRaceEligibleAlgorithms,
  validateRaceCompatibility,
} from '../experiment/algorithmRegistry.js';
import {
  ARRAY_DISTRIBUTIONS,
  EXPERIMENT_BOUNDS,
  SEARCH_CONFIGURATIONS,
  generateArrayInput,
  generateSearchInput,
} from '../experiment/inputGenerators.js';
import { getChallengingInputProfile } from '../experiment/challengingInputs.js';
import { RACE_MODES } from '../experiment/raceEngine.js';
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

function formatMetric(value) {
  return value === null || value === undefined ? 'N/A' : String(value);
}

export function RaceArenaPage() {
  const [domain, setDomain] = useState('sorting');
  const [selectedIds, setSelectedIds] = useState(['bubble-sort', 'insertion-sort', 'merge-sort', 'quick-sort-lomuto']);
  const [distribution, setDistribution] = useState('uniform-random');
  const [size, setSize] = useState(16);
  const [seed, setSeed] = useState(42);
  const [warmupRuns, setWarmupRuns] = useState(2);
  const [measuredRuns, setMeasuredRuns] = useState(7);
  const [mode, setMode] = useState(RACE_MODES.VISUAL);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [raceResult, setRaceResult] = useState(null);

  // Visual race playback state
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const workerClientRef = useRef(null);
  useEffect(() => {
    workerClientRef.current = createExperimentWorkerClient();
    return () => {
      workerClientRef.current?.dispose();
      workerClientRef.current = null;
    };
  }, []);

  const eligibleAlgorithms = useMemo(() => getRaceEligibleAlgorithms(domain), [domain]);
  const compatibility = useMemo(() => validateRaceCompatibility(domain, selectedIds), [domain, selectedIds]);
  const challengingProfile = useMemo(
    () => getChallengingInputProfile(selectedIds[0] || 'bubble-sort'),
    [selectedIds]
  );

  const maxTraceLength = useMemo(() => {
    if (!raceResult?.participants?.length) return 0;
    return Math.max(0, ...raceResult.participants.map((p) => p.frames?.length || 0));
  }, [raceResult]);

  useEffect(() => {
    if (!isPlaying || maxTraceLength === 0) return undefined;
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        if (prev + 1 >= maxTraceLength) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 140);
    return () => clearInterval(timer);
  }, [isPlaying, maxTraceLength]);

  const handleDomainChange = (nextDomain) => {
    setDomain(nextDomain);
    setRaceResult(null);
    setError(null);
    setIsPlaying(false);
    setStepIndex(0);
    if (nextDomain === 'searching') {
      setSelectedIds(['linear-search', 'binary-search-iterative', 'jump-search']);
      setDistribution('target-middle');
    } else {
      setSelectedIds(['bubble-sort', 'insertion-sort', 'merge-sort', 'quick-sort-lomuto']);
      setDistribution('uniform-random');
    }
  };

  const toggleAlgorithm = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  };

  const handleRunRace = async () => {
    if (!compatibility.compatible || running) return;
    setRunning(true);
    setError(null);
    setIsPlaying(false);
    setStepIndex(0);

    try {
      const clampedVisualSize = Math.min(EXPERIMENT_BOUNDS.MAX_VISUAL_ARRAY_SIZE, Math.max(4, Number(size) || 16));
      let input;
      if (domain === 'searching') {
        const anyRequiresSorted = compatibility.participants?.some((p) => p.requiresSorted);
        input = generateSearchInput({
          configuration: distribution,
          size: clampedVisualSize,
          seed: Number(seed) || 42,
          requiresSorted: Boolean(anyRequiresSorted),
          maxSize: EXPERIMENT_BOUNDS.MAX_VISUAL_ARRAY_SIZE,
        });
      } else {
        input = generateArrayInput({
          distribution,
          size: clampedVisualSize,
          seed: Number(seed) || 42,
          maxSize: EXPERIMENT_BOUNDS.MAX_VISUAL_ARRAY_SIZE,
          challengingAlgorithmId: selectedIds[0],
        });
      }

      const result = await workerClientRef.current.runRace(
        {
          domain,
          algorithmIds: selectedIds,
          input,
          seed: Number(seed) || 42,
          warmupRuns: Number(warmupRuns) || 2,
          measuredRuns: Number(measuredRuns) || 7,
          includeFrames: true,
        },
        { timeoutMs: 12000 }
      );

      setRaceResult(result);
      saveExperimentSummary({
        kind: 'race',
        title: `${domain === 'sorting' ? 'Sorting' : 'Searching'} Race (${selectedIds.length} algos)`,
        domain,
        distribution,
        algorithmIds: selectedIds,
        summary: result.inconclusiveWinner
          ? 'Inconclusive winner (within IQR uncertainty)'
          : `Fastest median: ${result.winnerId || 'N/A'}`,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Failed to execute algorithm race.');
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
    if (!raceResult) return;
    const json = buildExperimentJsonExport({
      kind: 'race',
      algorithmIds: selectedIds,
      distribution,
      seed: raceResult.seed,
      inputSizes: [size],
      repetitions: raceResult.measuredRuns,
      methodology: 'Sequential execution with warmup runs and seeded order rotation.',
      results: raceResult.participants.map((p) => ({
        id: p.id,
        name: p.name,
        oraclePassed: p.oracle.passed,
        metrics: p.metrics,
        benchmark: p.benchmark,
      })),
      environment: raceResult.environment,
    });
    downloadTextFile(`algolens-race-${domain}-seed-${raceResult.seed}.json`, json, 'application/json');
  };

  const handleExportCsv = () => {
    if (!raceResult) return;
    const headers = [
      'algorithm_id',
      'name',
      'oracle_passed',
      'steps',
      'comparisons',
      'reads',
      'writes',
      'swaps',
      'median_ms',
      'iqr_ms',
      'min_ms',
      'max_ms',
    ];
    const rows = raceResult.participants.map((p) => [
      p.id,
      p.name,
      p.oracle.passed ? 'PASS' : 'FAIL',
      p.metrics.steps,
      p.metrics.comparisons ?? 'N/A',
      p.metrics.reads ?? 'N/A',
      p.metrics.writes ?? 'N/A',
      p.metrics.swaps ?? 'N/A',
      p.benchmark?.median ?? 'N/A',
      p.benchmark?.iqr ?? 'N/A',
      p.benchmark?.min ?? 'N/A',
      p.benchmark?.max ?? 'N/A',
    ]);
    const csv = buildExperimentCsvExport({ headers, rows });
    downloadTextFile(`algolens-race-${domain}-seed-${raceResult.seed}.csv`, csv, 'text/csv');
  };

  const distOptions = domain === 'searching' ? SEARCH_CONFIGURATIONS : ARRAY_DISTRIBUTIONS;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <header className="border-b border-[#30363D] light:border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
            <Flag className="w-4 h-4" />
            <span>P06 Experimentation Subsystem</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Algorithm Race Arena
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 max-w-3xl">
            Race 2 to 6 compatible algorithms on identical, independently copied inputs across synchronized visual traces, operation counters, and repeated median/IQR benchmarks.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {raceResult && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-800 hover:bg-[#212830]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-800 hover:bg-[#212830]"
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
              <span>Stop Race</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!compatibility.compatible}
              onClick={handleRunRace}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0D1117] text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Race</span>
            </button>
          )}
        </div>
      </header>

      {/* Configuration Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
              1. Select Compatible Participants ({selectedIds.length}/6)
            </h2>
            <div className="flex items-center gap-1.5" role="group" aria-label="Problem Domain">
              {RACE_DOMAINS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleDomainChange(d.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    domain === d.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                      : 'border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-600'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
            {eligibleAlgorithms.map((algo) => {
              const active = selectedIds.includes(algo.id);
              return (
                <button
                  key={algo.id}
                  type="button"
                  onClick={() => toggleAlgorithm(algo.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 light:text-cyan-900 font-semibold'
                      : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-700 hover:border-[#3D444D]'
                  }`}
                >
                  {algo.name}
                </button>
              );
            })}
          </div>

          {!compatibility.compatible && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 light:text-rose-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{compatibility.reason}</span>
            </div>
          )}

          {compatibility.warnings?.map((w, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 light:text-amber-900"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>{w}</span>
            </div>
          ))}
        </div>

        {/* Input Generation Lab + Challenging Input Intelligence */}
        <div className="lg:col-span-5 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
            2. Input Generation & Benchmark Controls
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[#8B949E] light:text-slate-600 block">Distribution / Case</span>
              <select
                value={distribution}
                onChange={(e) => setDistribution(e.target.value)}
                className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-[#E6EDF3] light:text-slate-900"
              >
                {distOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[#8B949E] light:text-slate-600 block">
                Array Size (4–{EXPERIMENT_BOUNDS.MAX_VISUAL_ARRAY_SIZE})
              </span>
              <input
                type="number"
                min={4}
                max={EXPERIMENT_BOUNDS.MAX_VISUAL_ARRAY_SIZE}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-[#E6EDF3] light:text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#8B949E] light:text-slate-600 block">Deterministic Seed</span>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-[#E6EDF3] light:text-slate-900"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[#8B949E] light:text-slate-600 block">Warmup</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={warmupRuns}
                  onChange={(e) => setWarmupRuns(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1.5 text-[#E6EDF3] light:text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#8B949E] light:text-slate-600 block">Runs</span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={measuredRuns}
                  onChange={(e) => setMeasuredRuns(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1.5 text-[#E6EDF3] light:text-slate-900"
                />
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-amber-300 light:text-amber-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Challenging Input Insight ({challengingProfile.classification})
              </span>
              <button
                type="button"
                onClick={() => setDistribution(challengingProfile.recommendedDistribution)}
                className="text-[11px] font-mono text-cyan-400 light:text-cyan-700 hover:underline"
              >
                Apply Challenging
              </button>
            </div>
            <p className="text-[#8B949E] light:text-slate-600 leading-relaxed">
              {challengingProfile.whyChallenging}
            </p>
            <p className="text-[11px] font-mono text-[#8B949E] light:text-slate-500">
              {challengingProfile.complexityAssumption}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200 light:text-rose-900">
          {error}
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Race Execution Modes">
        <button
          type="button"
          role="tab"
          aria-selected={mode === RACE_MODES.VISUAL}
          onClick={() => setMode(RACE_MODES.VISUAL)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold ${
            mode === RACE_MODES.VISUAL
              ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
              : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#8B949E] light:text-slate-700'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Mode A: Visual Race</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === RACE_MODES.OPERATIONS}
          onClick={() => setMode(RACE_MODES.OPERATIONS)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold ${
            mode === RACE_MODES.OPERATIONS
              ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
              : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#8B949E] light:text-slate-700'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Mode B: Operation Counts</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === RACE_MODES.BENCHMARK}
          onClick={() => setMode(RACE_MODES.BENCHMARK)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold ${
            mode === RACE_MODES.BENCHMARK
              ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
              : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#8B949E] light:text-slate-700'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          <span>Mode C: Measured Benchmark</span>
        </button>
      </div>

      {/* Results Area */}
      {!raceResult ? (
        <div className="rounded-xl border border-dashed border-[#30363D] light:border-slate-300 bg-[#161B22]/50 light:bg-slate-50 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#E6EDF3] light:text-slate-800">
            Ready to Race
          </p>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Select 2 to 6 compatible algorithms above and click Start Race to execute synchronized traces and benchmarks.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {mode === RACE_MODES.VISUAL && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex(0);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-xs font-medium text-[#E6EDF3] light:text-slate-800"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart</span>
                  </button>
                </div>

                <div className="flex-1 min-w-[200px] flex items-center gap-3">
                  <input
                    type="range"
                    aria-label="Race Timeline Scrub"
                    min={0}
                    max={Math.max(0, maxTraceLength - 1)}
                    value={stepIndex}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setStepIndex(Number(e.target.value));
                    }}
                    className="w-full accent-cyan-400"
                  />
                  <span className="text-xs font-mono text-[#8B949E] light:text-slate-600 tabular-nums shrink-0">
                    Step {stepIndex + 1} / {maxTraceLength}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {raceResult.participants.map((p) => {
                  const frameIdx = Math.min(stepIndex, Math.max(0, (p.frames?.length || 1) - 1));
                  const frame = p.frames?.[frameIdx];
                  const values = Array.isArray(frame?.state) ? frame.state : [];
                  const maxVal = Math.max(1, ...values.map((v) => Math.abs(v)));
                  const progressPct = p.frameCount > 0 ? Math.round(((frameIdx + 1) / p.frameCount) * 100) : 0;

                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900 truncate">
                          {p.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono ${
                            p.oracle.passed
                              ? 'bg-emerald-500/15 text-emerald-300 light:text-emerald-700'
                              : 'bg-rose-500/15 text-rose-300 light:text-rose-700'
                          }`}
                        >
                          {p.oracle.passed ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {p.oracle.passed ? 'Oracle OK' : 'Oracle Fail'}
                        </span>
                      </div>

                      <div className="h-28 flex items-end gap-0.5 rounded-lg bg-[#0D1117] light:bg-slate-50 p-2 border border-[#30363D] light:border-slate-200">
                        {values.slice(0, 40).map((val, idx) => {
                          const h = Math.max(8, Math.round((Math.abs(val) / maxVal) * 100));
                          const isHighlighted = frame?.highlights?.active?.includes(idx);
                          return (
                            <div
                              key={idx}
                              style={{ height: `${h}%` }}
                              className={`flex-1 rounded-t-xs transition-all ${
                                isHighlighted ? 'bg-amber-400' : 'bg-cyan-500/75 light:bg-cyan-600'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between text-[#8B949E] light:text-slate-600 font-mono text-[11px]">
                          <span>{frame?.opType || 'idle'}</span>
                          <span>{progressPct}% ({frameIdx + 1}/{p.frameCount})</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#0D1117] light:bg-slate-200 overflow-hidden">
                          <div className="h-full bg-cyan-400" style={{ width: `${progressPct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === RACE_MODES.OPERATIONS && (
            <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-600 font-mono">
                  <tr>
                    <th className="px-4 py-3">Algorithm</th>
                    <th className="px-4 py-3">Oracle</th>
                    <th className="px-4 py-3">Steps</th>
                    <th className="px-4 py-3">Comparisons</th>
                    <th className="px-4 py-3">Reads</th>
                    <th className="px-4 py-3">Writes</th>
                    <th className="px-4 py-3">Swaps</th>
                    <th className="px-4 py-3">Allocations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D] light:divide-slate-200">
                  {raceResult.participants.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-[#E6EDF3] light:text-slate-900">{p.name}</td>
                      <td className="px-4 py-3">
                        <span className={p.oracle.passed ? 'text-emerald-400' : 'text-rose-400'}>
                          {p.oracle.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatMetric(p.metrics.steps)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatMetric(p.metrics.comparisons)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatMetric(p.metrics.reads)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatMetric(p.metrics.writes)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatMetric(p.metrics.swaps)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatMetric(p.metrics.allocations)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {mode === RACE_MODES.BENCHMARK && (
            <div className="space-y-3">
              {raceResult.inconclusiveWinner && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 light:text-amber-900">
                  <strong>Statistical Uncertainty Notice:</strong> Top participants have overlapping interquartile ranges (IQR) or sub-0.05 ms difference; no definitive winner is claimed.
                </div>
              )}
              <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-600 font-mono">
                    <tr>
                      <th className="px-4 py-3">Algorithm</th>
                      <th className="px-4 py-3">Median (ms)</th>
                      <th className="px-4 py-3">IQR (ms)</th>
                      <th className="px-4 py-3">Min (ms)</th>
                      <th className="px-4 py-3">Max (ms)</th>
                      <th className="px-4 py-3">Runs</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#30363D] light:divide-slate-200">
                    {raceResult.participants.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-semibold text-[#E6EDF3] light:text-slate-900">
                          {p.name}
                          {raceResult.winnerId === p.id && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 light:text-emerald-800 text-[10px] font-mono">
                              Fastest
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">{p.benchmark?.median}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">{p.benchmark?.iqr}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">{p.benchmark?.min}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">{p.benchmark?.max}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">{p.benchmark?.count}</td>
                        <td className="px-4 py-3">
                          {p.oracle.passed ? 'Verified' : `Excluded (${p.oracle.violatedInvariant})`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-[#8B949E] light:text-slate-600 font-mono">
                Environment: {raceResult.environment.runtime} • {raceResult.environment.timingNote}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default RaceArenaPage;
