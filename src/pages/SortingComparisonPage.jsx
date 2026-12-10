import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  compareSortingAdaptersAsync,
  getComparableSortingProfiles,
} from '../algorithms/sorting/comparisonLab.js';
import { getSharedAlgorithmWorkerClient } from '../engine/worker/workerClient.js';
import { ArrayVisualizer } from '../visualizers/ArrayVisualizer.jsx';
import {
  GitCompare,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  AlertTriangle,
  ArrowUpAZ,
  ArrowDownZA,
  Info,
} from 'lucide-react';

const PRESET_INPUTS = [
  { label: 'Default (6)', value: '42, 17, 89, 5, 23, 64' },
  { label: 'Reverse (8)', value: '80, 70, 60, 50, 40, 30, 20, 10' },
  { label: 'Nearly Sorted (8)', value: '10, 20, 45, 35, 50, 75, 65, 90' },
  { label: 'Duplicates (8)', value: '30, 15, 30, 10, 15, 30, 10, 20' },
  { label: 'All Equal (6)', value: '25, 25, 25, 25, 25, 25' },
  { label: 'Power-of-2 (8)', value: '38, 27, 43, 3, 9, 82, 10, 19' },
  { label: 'Bounded Negatives', value: '35, -20, 75, -50, 0, 42, -15, 18' },
];

const DEFAULT_SELECTION = [
  'bubble-sort',
  'insertion-sort',
  'merge-sort',
  'quick-sort-lomuto',
  'heap-sort',
  'tim-sort',
  'intro-sort',
];

export function SortingComparisonPage() {
  const profiles = useMemo(() => getComparableSortingProfiles(), []);
  const [selectedIds, setSelectedIds] = useState(DEFAULT_SELECTION);
  const [inputText, setInputText] = useState('38, 27, 43, 3, 9, 82, 10, 19');
  const [order, setOrder] = useState('asc');
  const [parseError, setParseError] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [comparison, setComparison] = useState({ input: [], results: [], skipped: [] });

  // Synchronized multi-view preview state (for up to first 3 successful runs)
  const [syncStep, setSyncStep] = useState(0);
  const [isSyncPlaying, setIsSyncPlaying] = useState(false);
  const activeRunAbortRef = useRef(null);

  useEffect(() => {
    return () => {
      activeRunAbortRef.current?.abort();
      activeRunAbortRef.current = null;
      getSharedAlgorithmWorkerClient().cancelByKey('sorting-comparison');
    };
  }, []);

  const runComparison = async (idsToRun = selectedIds, rawText = inputText, runOrder = order) => {
    setParseError(null);
    const parts = rawText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsed = parts.map(Number);

    if (parsed.length === 0 || parsed.some((n) => Number.isNaN(n) || !Number.isFinite(n))) {
      setParseError('Enter valid comma-separated integers (e.g. 38, 27, 43, 3, 9, 82, 10, 19).');
      return;
    }
    if (parsed.length > 50) {
      setParseError('Shared comparison input is capped at 50 elements.');
      return;
    }
    if (idsToRun.length === 0) {
      setParseError('Select at least one sorting algorithm to compare.');
      return;
    }

    activeRunAbortRef.current?.abort();
    const controller = new AbortController();
    activeRunAbortRef.current = controller;

    setIsRunning(true);
    setIsSyncPlaying(false);
    setSyncStep(0);
    try {
      const outcome = await compareSortingAdaptersAsync(idsToRun, parsed, {
        order: runOrder,
        includeFrames: true,
        signal: controller.signal,
        supersedeKey: 'sorting-comparison',
      });
      if (!controller.signal.aborted) {
        setComparison(outcome);
      }
    } catch (err) {
      if (!err?.cancelled && err?.name !== 'AbortError') {
        setParseError(err?.message || 'Comparison failed.');
      }
    } finally {
      if (activeRunAbortRef.current === controller) {
        setIsRunning(false);
      }
    }
  };

  useEffect(() => {
    runComparison(DEFAULT_SELECTION, '38, 27, 43, 3, 9, 82, 10, 19', 'asc');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const previewRuns = useMemo(() => comparison.results.slice(0, 3), [comparison.results]);
  const maxSyncSteps = useMemo(
    () => previewRuns.reduce((max, r) => Math.max(max, r.frames?.length || 0), 1),
    [previewRuns]
  );

  useEffect(() => {
    if (!isSyncPlaying) return undefined;
    if (syncStep >= maxSyncSteps - 1) {
      setIsSyncPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setSyncStep((prev) => Math.min(maxSyncSteps - 1, prev + 1));
    }, 320);
    return () => clearTimeout(timer);
  }, [isSyncPlaying, syncStep, maxSyncSteps]);

  const toggleAlgorithm = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyQuickGroup = (ids) => {
    setSelectedIds(ids);
    runComparison(ids, inputText, order);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-[#30363D] light:border-[#D0D7DE] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full text-xs font-mono bg-indigo-500/10 text-indigo-400 light:text-indigo-700 border border-indigo-500/25">
            <GitCompare className="w-3.5 h-3.5" />
            <span>AlgoLens Comparison Laboratory • 25 Sorting Algorithms</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] light:text-[#1F2328]">
            Sorting Comparison Laboratory
          </h1>
          <p className="text-sm text-[#8B949E] max-w-3xl">
            Execute multiple sorting algorithms side-by-side on identical inputs to contrast exact
            comparison counts, swaps, memory reads/writes, frame counts, and stability.
          </p>
        </div>

        <Link
          to="/workspace/sorting/explorer"
          className="px-3.5 py-2 rounded-lg bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/50 text-xs font-mono text-[#E6EDF3] light:text-[#1F2328] shrink-0 self-start"
        >
          Browse All 25 Algorithms
        </Link>
      </div>

      {/* Algorithm Selector & Shared Input */}
      <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] light:text-[#1F2328]">
            1. Select Algorithms ({selectedIds.length} selected)
          </span>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => applyQuickGroup(DEFAULT_SELECTION)}
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
            >
              Classic + Hybrid (7)
            </button>
            <button
              type="button"
              onClick={() =>
                applyQuickGroup([
                  'quick-sort-lomuto',
                  'quick-sort-hoare',
                  'three-way-quick-sort',
                  'randomized-quick-sort',
                  'intro-sort',
                ])
              }
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
            >
              Quick Variants (5)
            </button>
            <button
              type="button"
              onClick={() =>
                applyQuickGroup([
                  'counting-sort',
                  'radix-sort',
                  'bucket-sort',
                  'pigeonhole-sort',
                ])
              }
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
            >
              Non-Comparison / Distribution (4)
            </button>
            <button
              type="button"
              onClick={() => applyQuickGroup(profiles.map((p) => p.id))}
              className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-indigo-300 light:text-indigo-700 hover:text-indigo-200 light:hover:text-indigo-800"
            >
              Select All 25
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
          {profiles.map((profile) => {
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
          <div className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] light:text-[#1F2328]">
            2. Shared Input Dataset & Order
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              aria-label="Shared comparison input array"
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
            />
            <div className="flex items-center space-x-1 bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setOrder('asc')}
                className={`px-2.5 py-1 rounded text-xs font-medium flex items-center space-x-1 ${
                  order === 'asc' ? 'bg-indigo-600 text-white' : 'text-[#8B949E]'
                }`}
              >
                <ArrowUpAZ className="w-3.5 h-3.5" />
                <span>Asc</span>
              </button>
              <button
                type="button"
                onClick={() => setOrder('desc')}
                className={`px-2.5 py-1 rounded text-xs font-medium flex items-center space-x-1 ${
                  order === 'desc' ? 'bg-indigo-600 text-white' : 'text-[#8B949E]'
                }`}
              >
                <ArrowDownZA className="w-3.5 h-3.5" />
                <span>Desc</span>
              </button>
            </div>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => runComparison(selectedIds, inputText, order)}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isRunning ? 'Executing...' : 'Run Comparison'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#8B949E]">Presets:</span>
            {PRESET_INPUTS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setInputText(preset.value);
                  runComparison(selectedIds, preset.value, order);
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

      {/* Domain Incompatibility / Skipped Notice */}
      {comparison.skipped.length > 0 && (
        <div
          data-testid="comparison-skipped-box"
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
          <strong>Measurement Note:</strong> Operation counters (Comparisons, Swaps, Reads, Writes,
          Frames) reflect exact deterministic step counts across each algorithm&apos;s trace.
          <strong> JS Frame Gen (ms)</strong> measures browser trace generation overhead rather than
          compiled C execution speed.
        </span>
      </div>

      {/* Results Matrix Table */}
      <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] font-mono">
                <th className="py-2.5 px-3">Algorithm</th>
                <th className="py-2.5 px-3 text-right">Comparisons</th>
                <th className="py-2.5 px-3 text-right">Swaps</th>
                <th className="py-2.5 px-3 text-right">Shifts</th>
                <th className="py-2.5 px-3 text-right">Reads</th>
                <th className="py-2.5 px-3 text-right">Writes</th>
                <th className="py-2.5 px-3 text-right">Depth</th>
                <th className="py-2.5 px-3 text-right">Frames</th>
                <th className="py-2.5 px-3 text-right">JS Frame Gen</th>
                <th className="py-2.5 px-3">Avg / Worst</th>
                <th className="py-2.5 px-3">Properties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363D]/60 light:divide-[#D0D7DE]">
              {comparison.results.map((row) => (
                <tr key={row.id} className="hover:bg-[#1C2128]/70 light:hover:bg-[#F6F8FA]">
                  <td className="py-2.5 px-3 font-medium">
                    <Link
                      to={`/workspace/sorting/${row.id}`}
                      className="text-indigo-300 light:text-indigo-700 hover:underline font-mono"
                    >
                      {row.name}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-amber-300 light:text-amber-700">
                    {typeof row.comparisons === 'number' ? row.comparisons : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-pink-300 light:text-pink-700">
                    {typeof row.swaps === 'number' ? row.swaps : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-sky-300 light:text-sky-700" title="Array shifts (N/A shown as — for non-shifting algorithms)">
                    {typeof row.shifts === 'number' ? row.shifts : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-indigo-300 light:text-indigo-700">
                    {typeof row.reads === 'number' ? row.reads : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-cyan-300 light:text-cyan-700">
                    {typeof row.writes === 'number' ? row.writes : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-purple-300 light:text-purple-700" title="Peak recursion depth (— for iterative algorithms)">
                    {typeof row.maxRecursionDepth === 'number' ? row.maxRecursionDepth : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#E6EDF3] light:text-[#1F2328]">
                    {row.steps}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#8B949E]">
                    {row.genDurationMs} ms
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#8B949E]">
                    {row.average} / {row.worst}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px]">
                    <span className={row.stable ? 'text-emerald-400 light:text-emerald-700' : 'text-[#8B949E]'}>
                      {row.stable ? 'Stable' : 'Unstable'}
                    </span>
                    <span className="text-[#8B949E]">
                      {' '}
                      • {row.inPlace ? 'In-Place' : 'Aux Mem'}
                    </span>
                  </td>
                </tr>
              ))}
              {comparison.results.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-6 text-center text-[#8B949E]">
                    No executed results yet. Adjust your selection or dataset and click Run Comparison.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Synchronized Playback Preview (Up to 3 Algorithms) */}
      {previewRuns.length > 0 && (
        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#E6EDF3] light:text-[#1F2328]">
                Synchronized Side-by-Side Execution Preview (First {previewRuns.length})
              </h2>
              <p className="text-xs text-[#8B949E]">
                Global step {syncStep + 1} / {maxSyncSteps} across shared input [{comparison.input.join(', ')}]
              </p>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                aria-label="Reset synchronized playback"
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
                onClick={() => setIsSyncPlaying((p) => !p)}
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

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {previewRuns.map((run) => {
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
                  <div className="text-[11px] text-[#8B949E] truncate">
                    {frame?.explanation}
                  </div>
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
