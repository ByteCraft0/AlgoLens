import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TWO_POINTER_LAB_MODES,
  COMPARABLE_TWO_POINTER_GROUPS,
  buildTechniqueExplorationSummary,
  runComparableTwoPointerCohort,
} from '../algorithms/twoPointers/twoPointerComparisonLab.js';
import { GitCompare, Play, Info, Layers, ArrowRight } from 'lucide-react';

export function TwoPointerComparisonPage() {
  const [mode, setMode] = useState(TWO_POINTER_LAB_MODES.EXPLORATION);
  const [selectedCohortId, setSelectedCohortId] = useState(COMPARABLE_TWO_POINTER_GROUPS[0].id);
  const [cohortOutcome, setCohortOutcome] = useState(null);
  const [loadingCohort, setLoadingCohort] = useState(false);

  const explorationRows = useMemo(() => buildTechniqueExplorationSummary(), []);

  useEffect(() => {
    if (mode !== TWO_POINTER_LAB_MODES.COMPARABLE) return undefined;
    let cancelled = false;
    setLoadingCohort(true);
    runComparableTwoPointerCohort(selectedCohortId)
      .then((res) => {
        if (!cancelled) {
          setCohortOutcome(res);
          setLoadingCohort(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingCohort(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, selectedCohortId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-[#30363D] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full text-xs font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
            <GitCompare className="w-3.5 h-3.5" />
            <span>Phase 02.2 • Two-Pointer Technique &amp; Cohort Lab</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Two-Pointer Technique Laboratory
          </h1>
          <p className="text-sm text-[#8B949E] max-w-3xl">
            Contrast pointer invariants, sorting requirements, and space costs cleanly across all 14
            algorithms, or run genuinely comparable cohorts side-by-side on shared datasets.
          </p>
        </div>

        <Link
          to="/workspace/two-pointers/explorer"
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-400 text-xs font-mono text-[#E6EDF3] light:text-[#1F2328] transition-colors self-start"
        >
          <span>Browse Two-Pointer Explorer (14)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="tp-lab-mode-exploration"
          onClick={() => setMode(TWO_POINTER_LAB_MODES.EXPLORATION)}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            mode === TWO_POINTER_LAB_MODES.EXPLORATION
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-[#161B22] light:bg-white text-[#8B949E] border-[#30363D] light:border-[#D0D7DE] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
          }`}
        >
          Technique Exploration Mode (All 14 Patterns)
        </button>
        <button
          type="button"
          data-testid="tp-lab-mode-comparable"
          onClick={() => setMode(TWO_POINTER_LAB_MODES.COMPARABLE)}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            mode === TWO_POINTER_LAB_MODES.COMPARABLE
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-[#161B22] light:bg-white text-[#8B949E] border-[#30363D] light:border-[#D0D7DE] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
          }`}
        >
          Comparable Execution Mode (Shared Input Cohorts)
        </button>
      </div>

      {mode === TWO_POINTER_LAB_MODES.EXPLORATION ? (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200 light:text-indigo-800 flex items-start space-x-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400 light:text-indigo-600" />
            <span>
              <strong>Pedagogical Note:</strong> Algorithms solving fundamentally different problem
              contracts (e.g., Trapping Rain Water vs Dutch National Flag) are contrasted by
              invariant family, preconditions, and asymptotic complexity rather than ranked by raw step count.
            </span>
          </div>

          <div className="overflow-x-auto bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#30363D] light:border-[#D0D7DE] text-[11px] font-mono uppercase text-[#8B949E]">
                  <th className="p-3">Algorithm</th>
                  <th className="p-3">Pattern Family</th>
                  <th className="p-3">Sorted Input?</th>
                  <th className="p-3">Time</th>
                  <th className="p-3">Space</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30363D]/60 light:divide-[#D0D7DE]">
                {explorationRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#1C2128]/50 light:hover:bg-[#F6F8FA]">
                    <td className="p-3 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                      {row.name}
                    </td>
                    <td className="p-3 font-mono text-indigo-300 light:text-indigo-700">{row.primaryCategory}</td>
                    <td className="p-3 font-mono">
                      {row.requiresSorted ? (
                        <span className="text-amber-300 light:text-amber-700">Required</span>
                      ) : (
                        <span className="text-emerald-300 light:text-emerald-700">Not required</span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-cyan-300 light:text-cyan-700">{row.timeWorst}</td>
                    <td className="p-3 font-mono text-[#8B949E]">{row.space}</td>
                    <td className="p-3">
                      <Link
                        to={`/workspace/two-pointers/${row.id}`}
                        className="inline-flex items-center space-x-1 text-indigo-400 light:text-indigo-600 hover:underline font-mono"
                      >
                        <Play className="w-3 h-3" />
                        <span>Inspect</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {COMPARABLE_TWO_POINTER_GROUPS.map((cohort) => (
              <button
                key={cohort.id}
                type="button"
                data-testid={`tp-cohort-${cohort.id}`}
                onClick={() => setSelectedCohortId(cohort.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                  selectedCohortId === cohort.id
                    ? 'bg-emerald-600 text-white border-emerald-500 font-semibold'
                    : 'bg-[#161B22] light:bg-white text-[#8B949E] border-[#30363D] light:border-[#D0D7DE] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
                }`}
              >
                {cohort.title}
              </button>
            ))}
          </div>

          {loadingCohort ? (
            <div className="p-8 text-center text-xs font-mono text-[#8B949E]">
              Running shared cohort execution...
            </div>
          ) : cohortOutcome ? (
            <div className="space-y-4">
              <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-2">
                <div className="flex items-center space-x-2 text-xs font-semibold text-[#E6EDF3] light:text-[#1F2328]">
                  <Layers className="w-4 h-4 text-emerald-400 light:text-emerald-600" />
                  <span>{cohortOutcome.cohort.title}</span>
                </div>
                <p className="text-xs text-[#8B949E]">{cohortOutcome.cohort.description}</p>
                <div className="text-[11px] font-mono text-cyan-300 light:text-cyan-700">
                  Shared Input: {JSON.stringify(cohortOutcome.input)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cohortOutcome.rows.map((row) => (
                  <div
                    key={row.id}
                    data-testid={`tp-lab-result-${row.id}`}
                    className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                          {row.name}
                        </h3>
                        <span className="text-[10px] font-mono text-indigo-300 light:text-indigo-700">
                          {row.primaryCategory}
                        </span>
                      </div>
                      <Link
                        to={`/workspace/two-pointers/${row.id}`}
                        className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-mono"
                      >
                        Open
                      </Link>
                    </div>

                    {row.valid ? (
                      <>
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                          <div className="p-2 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                            <div className="text-[10px] text-[#8B949E]">Frames</div>
                            <div className="font-bold text-[#E6EDF3] light:text-[#1F2328]">{row.frameCount}</div>
                          </div>
                          <div className="p-2 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                            <div className="text-[10px] text-[#8B949E]">Comparisons</div>
                            <div className="font-bold text-amber-300 light:text-amber-700">{row.comparisons}</div>
                          </div>
                          <div className="p-2 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                            <div className="text-[10px] text-[#8B949E]">Reads / Writes</div>
                            <div className="font-bold text-cyan-300 light:text-cyan-700">
                              {row.reads} / {row.writes}
                            </div>
                          </div>
                          <div className="p-2 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                            <div className="text-[10px] text-[#8B949E]">Pointer Moves</div>
                            <div className="font-bold text-indigo-300 light:text-indigo-700">{row.pointerAdvances}</div>
                          </div>
                        </div>
                        {(row.preprocessingComparisons > 0 || row.preprocessingSwaps > 0) && (
                          <div className="text-[11px] font-mono text-amber-300 light:text-amber-700 bg-amber-500/10 border border-amber-500/25 rounded px-2.5 py-1.5">
                            Stage 1 Sort Preprocessing: {row.preprocessingComparisons} cmp,{' '}
                            {row.preprocessingSwaps} shift/swap
                          </div>
                        )}
                        <div className="text-[11px] font-mono text-emerald-300 light:text-emerald-700">{row.summary}</div>
                      </>
                    ) : (
                      <div className="text-xs text-rose-300 light:text-rose-700">{row.error}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
