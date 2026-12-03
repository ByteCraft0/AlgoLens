import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  compareSearchingAdaptersAsync,
  getComparableSearchingProfiles,
} from '../algorithms/searching/searchingComparisonLab.js';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
import {
  GitCompare,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  AlertTriangle,
  Info,
} from 'lucide-react';

const PRESET_DATASETS = [
  { label: 'Sorted (10)', array: '3, 9, 14, 21, 27, 34, 42, 56, 68, 81', target: '42' },
  { label: 'Duplicates (9)', array: '2, 5, 5, 5, 8, 12, 12, 18, 25', target: '5' },
  { label: 'Absent Target', array: '3, 9, 14, 21, 27, 34, 42, 56, 68, 81', target: '35' },
  { label: 'Unsorted (8)', array: '24, 11, 45, 8, 37, 19, 52, 14', target: '37' },
  { label: 'Rotated (10)', array: '34, 42, 56, 68, 81, 3, 9, 14, 21, 27', target: '14' },
  { label: 'All Equal (6)', array: '7, 7, 7, 7, 7, 7', target: '7' },
];

const DEFAULT_SELECTION = ['linear-search', 'binary-search-iterative', 'jump-search'];

export function SearchingComparisonPage() {
  const profiles = useMemo(() => getComparableSearchingProfiles(), []);
  const arrayProfiles = useMemo(() => profiles.filter((p) => !p.requiresMatrix), [profiles]);
  const [selectedIds, setSelectedIds] = useState(DEFAULT_SELECTION);
  const [arrayText, setArrayText] = useState('3, 9, 14, 21, 27, 34, 42, 56, 68, 81');
  const [targetText, setTargetText] = useState('42');
  const [parseError, setParseError] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [comparison, setComparison] = useState({
    input: { array: [], target: 0 },
    results: [],
    skipped: [],
    hasMixedResultSemantics: false,
  });

  // Synchronized playback controls (speed + timeline seeking)
  const [syncStep, setSyncStep] = useState(0);
  const [isSyncPlaying, setIsSyncPlaying] = useState(false);
  const [syncSpeed, setSyncSpeed] = useState(1);

  const runComparison = async (
    idsToRun = selectedIds,
    rawArray = arrayText,
    rawTarget = targetText
  ) => {
    setParseError(null);
    const trimmed = String(rawArray || '').trim();
    const parsedArr = trimmed
      ? trimmed.split(',').map((s) => s.trim()).filter(Boolean).map(Number)
      : [];
    const parsedTarget = Number(String(rawTarget || '').trim());

    if (
      parsedArr.some((n) => !Number.isFinite(n) || !Number.isInteger(n)) ||
      String(rawTarget || '').trim() === '' ||
      !Number.isFinite(parsedTarget) ||
      !Number.isInteger(parsedTarget)
    ) {
      setParseError('Enter valid comma-separated integers for the array and a finite integer target.');
      return;
    }
    if (parsedArr.length > 50) {
      setParseError('Shared comparison input is capped at 50 elements.');
      return;
    }
    if (idsToRun.length === 0) {
      setParseError('Select between 1 and 3 compatible searching algorithms to compare.');
      return;
    }

    setIsRunning(true);
    setIsSyncPlaying(false);
    setSyncStep(0);
    try {
      const outcome = await compareSearchingAdaptersAsync(
        idsToRun.slice(0, 3),
        { array: parsedArr, target: parsedTarget },
        { includeFrames: true }
      );
      setComparison(outcome);
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    runComparison(DEFAULT_SELECTION, '3, 9, 14, 21, 27, 34, 42, 56, 68, 81', '42');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxSyncSteps = useMemo(
    () => comparison.results.reduce((max, r) => Math.max(max, r.frames?.length || 0), 1),
    [comparison.results]
  );

  useEffect(() => {
    if (!isSyncPlaying) return undefined;
    if (syncStep >= maxSyncSteps - 1) {
      setIsSyncPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setSyncStep((prev) => Math.min(maxSyncSteps - 1, prev + 1));
    }, Math.max(80, Math.round(500 / syncSpeed)));
    return () => clearTimeout(timer);
  }, [isSyncPlaying, syncStep, maxSyncSteps, syncSpeed]);

  const toggleAlgorithm = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const applyQuickGroup = (ids) => {
    const capped = ids.slice(0, 3);
    setSelectedIds(capped);
    runComparison(capped, arrayText, targetText);
  };

  const formatResultValue = (res) => {
    if (!res) return '—';
    if (res.status === 'boundary-found') {
      return `ins[${res.insertionIndex}]`;
    }
    if (res.status === 'found') {
      return `idx[${res.index}]`;
    }
    if (res.status === 'not-found') {
      return 'Not Found (-1)';
    }
    return '—';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-[#30363D] light:border-[#D0D7DE] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full text-xs font-mono bg-indigo-500/10 text-indigo-400 light:text-indigo-700 border border-indigo-500/25">
            <GitCompare className="w-3.5 h-3.5" />
            <span>AlgoLens Searching Comparison Laboratory • Up to 3 Algorithms</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Searching Comparison Laboratory
          </h1>
          <p className="text-sm text-[#8B949E] max-w-3xl">
            Compare up to three compatible 1D searching algorithms side-by-side on identical shared
            array and target inputs without silently mutating data. (2D Matrix Search has its own
            dedicated 2D workspace.)
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start">
          <Link
            to="/workspace/searching/sorted-matrix-search"
            className="px-3 py-2 rounded-lg bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/50 text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
          >
            2D Matrix Workspace
          </Link>
          <Link
            to="/workspace/searching/explorer"
            className="px-3.5 py-2 rounded-lg bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/50 text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
          >
            Browse All 20
          </Link>
        </div>
      </div>

      {/* Selector & Shared Input */}
      <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            1. Select up to 3 Algorithms ({selectedIds.length} / 3 selected)
          </span>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => applyQuickGroup(['linear-search', 'binary-search-iterative', 'jump-search'])}
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
            >
              Linear vs Binary vs Jump
            </button>
            <button
              type="button"
              onClick={() => applyQuickGroup(['binary-search-iterative', 'interpolation-search', 'ternary-search'])}
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
            >
              Binary vs Interp vs Ternary
            </button>
            <button
              type="button"
              onClick={() => applyQuickGroup(['first-occurrence-search', 'lower-bound', 'upper-bound'])}
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
            >
              Duplicate Boundaries (3)
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-rose-400 light:text-rose-700 hover:text-rose-300 light:hover:text-rose-800"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {arrayProfiles.map((profile) => {
            const active = selectedIds.includes(profile.id);
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => toggleAlgorithm(profile.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors border ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                    : 'bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] border-[#30363D] light:border-[#D0D7DE] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
                }`}
              >
                {profile.name}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#30363D]/70 light:border-[#D0D7DE] space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            2. Shared Input Array &amp; Target
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={arrayText}
              onChange={(e) => setArrayText(e.target.value)}
              aria-label="Shared searching comparison input array"
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
            />
            <label className="flex items-center space-x-1.5 text-xs font-mono text-[#8B949E]">
              <span>Target:</span>
              <input
                type="text"
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                aria-label="Shared searching comparison target"
                className="w-24 px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
              />
            </label>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => runComparison(selectedIds, arrayText, targetText)}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isRunning ? 'Executing...' : 'Run Comparison'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#8B949E]">Presets:</span>
            {PRESET_DATASETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setArrayText(preset.array);
                  setTargetText(preset.target);
                  runComparison(selectedIds, preset.array, preset.target);
                }}
                className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {parseError && (
            <div className="text-xs text-rose-400 light:text-rose-700 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
              {parseError}
            </div>
          )}
        </div>
      </div>

      {/* Mixed Result Semantics Advisory */}
      {comparison.hasMixedResultSemantics && (
        <div
          data-testid="searching-mixed-semantics-notice"
          className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-3.5 flex items-start space-x-2 text-xs text-indigo-200 light:text-indigo-800"
        >
          <Info className="w-4 h-4 text-indigo-400 light:text-indigo-600 shrink-0 mt-0.5" />
          <span>
            <strong>Distinct Result Semantics Active:</strong> Selected algorithms define different
            output contracts (e.g., Exact Match vs. First/Last Occurrence vs. Insertion Boundary
            [0..n]). Returning different indices on duplicates or missing keys reflects their
            documented specification, not an inconsistency.
          </span>
        </div>
      )}

      {/* Domain Incompatibility / Skipped Notice */}
      {comparison.skipped.length > 0 && (
        <div
          data-testid="searching-comparison-skipped-box"
          className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 space-y-1.5"
        >
          <div className="flex items-center space-x-2 text-xs font-semibold text-amber-300 light:text-amber-700">
            <AlertTriangle className="w-4 h-4" />
            <span>
              Skipped Algorithms ({comparison.skipped.length} incompatible with current input domain)
            </span>
          </div>
          <ul className="text-xs text-[#E6EDF3]/90 light:text-[#1F2328] space-y-1 pl-6 list-disc">
            {comparison.skipped.map((item) => (
              <li key={item.id}>
                <strong>{item.name}:</strong> {item.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Honest Timing Note */}
      <div className="flex items-start space-x-2 text-xs text-[#8B949E] bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl px-4 py-2.5">
        <Info className="w-4 h-4 text-indigo-400 light:text-indigo-600 shrink-0 mt-0.5" />
        <span>
          <strong>Measurement Note:</strong> Target Comparisons, Probes, Array Reads, Iterations,
          and Range Reductions count exact deterministic algorithm steps.{' '}
          <strong>JS Frame Gen (ms)</strong> reflects JavaScript visualization frame-generation
          duration rather than native compiled C execution speed.
        </span>
      </div>

      {/* Results Table */}
      <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] font-mono">
                <th className="py-2.5 px-3">Algorithm</th>
                <th className="py-2.5 px-3">Result</th>
                <th className="py-2.5 px-3">Result Semantics</th>
                <th className="py-2.5 px-3 text-right">Comparisons</th>
                <th className="py-2.5 px-3 text-right">Probes</th>
                <th className="py-2.5 px-3 text-right">Reads</th>
                <th className="py-2.5 px-3 text-right">Iterations</th>
                <th className="py-2.5 px-3 text-right">Reductions</th>
                <th className="py-2.5 px-3">Space / Worst</th>
                <th className="py-2.5 px-3 text-right">JS Frame Gen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363D]/60 light:divide-[#D0D7DE]">
              {comparison.results.map((row) => (
                <tr key={row.id} className="hover:bg-[#1C2128]/70 light:hover:bg-[#F6F8FA]">
                  <td className="py-2.5 px-3 font-medium">
                    <Link
                      to={`/workspace/searching/${row.id}`}
                      className="text-indigo-300 light:text-indigo-700 hover:underline font-mono"
                    >
                      {row.name}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-400 light:text-emerald-700">
                    {formatResultValue(row.searchResult)}
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-[#8B949E]">
                    {row.resultSemanticLabel}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-amber-300 light:text-amber-700">
                    {row.targetComparisons ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-indigo-300 light:text-indigo-700">
                    {row.probes ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-cyan-300 light:text-cyan-700">
                    {row.reads ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#E6EDF3] light:text-[#1F2328]">
                    {row.iterations ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-purple-300 light:text-purple-700">
                    {row.rangeReductions ?? '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#8B949E]">
                    {row.space} / {row.worst}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#8B949E]">
                    {row.genDurationMs} ms
                  </td>
                </tr>
              ))}
              {comparison.results.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-6 text-center text-[#8B949E]">
                    No compatible results for this input. Adjust selection or dataset above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Synchronized Playback Preview */}
      {comparison.results.length > 0 && (
        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#E6EDF3] light:text-[#1F2328]">
                Synchronized Side-by-Side Execution ({comparison.results.length} Active)
              </h2>
              <p className="text-xs text-[#8B949E]">
                Step {syncStep + 1} / {maxSyncSteps} • Target: {comparison.input.target}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center space-x-1 bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] rounded-lg px-2 py-1 text-[11px] font-mono text-[#8B949E]">
                <span>Speed:</span>
                {[0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSyncSpeed(spd)}
                    className={`px-1.5 py-0.5 rounded ${
                      syncSpeed === spd ? 'bg-indigo-600 text-white' : 'hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label="Restart synchronized playback"
                onClick={() => {
                  setIsSyncPlaying(false);
                  setSyncStep(0);
                }}
                className="p-2 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328] hover:border-indigo-500"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Previous synchronized step"
                onClick={() => {
                  setIsSyncPlaying(false);
                  setSyncStep((s) => Math.max(0, s - 1));
                }}
                className="p-2 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328] hover:border-indigo-500"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Toggle synchronized playback"
                onClick={() => {
                  if (syncStep >= maxSyncSteps - 1) setSyncStep(0);
                  setIsSyncPlaying((p) => !p);
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center space-x-1"
              >
                {isSyncPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isSyncPlaying ? 'Pause' : 'Play Sync'}</span>
              </button>
              <button
                type="button"
                aria-label="Next synchronized step"
                onClick={() => {
                  setIsSyncPlaying(false);
                  setSyncStep((s) => Math.min(maxSyncSteps - 1, s + 1));
                }}
                className="p-2 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328] hover:border-indigo-500"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Timeline Scrubber */}
          <input
            type="range"
            min={0}
            max={Math.max(0, maxSyncSteps - 1)}
            value={syncStep}
            aria-label="Synchronized comparison timeline"
            onChange={(e) => {
              setIsSyncPlaying(false);
              setSyncStep(Number(e.target.value));
            }}
            className="w-full accent-indigo-500"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {comparison.results.map((run) => {
              const clampedIdx = Math.min(syncStep, Math.max(0, run.frames.length - 1));
              const frame = run.frames[clampedIdx];
              return (
                <div
                  key={run.id}
                  className="bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-indigo-300 light:text-indigo-700">{run.name}</span>
                    <span className="text-[#8B949E]">
                      Step {clampedIdx + 1} / {run.frames.length}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8B949E] truncate">{frame?.explanation}</div>
                  <ArrayVisualizer
                    state={frame?.state || []}
                    activeIds={frame?.activeIds || []}
                    comparisonIds={frame?.comparisonIds || []}
                    modifiedIds={frame?.modifiedIds || []}
                    finalizedIds={frame?.finalizedIds || []}
                    candidateIds={frame?.candidateIds || []}
                    operationType={frame?.operationType || null}
                    metadata={frame?.metadata || null}
                    showViewToggle={false}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
