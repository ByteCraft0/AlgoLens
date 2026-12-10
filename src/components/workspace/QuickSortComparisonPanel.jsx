import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, ChevronDown, ChevronUp, ArrowRight, Info } from 'lucide-react';
import { quickSortLomutoAdapter } from '../../algorithms/sorting/quickSortLomutoAdapter.js';
import { quickSortHoareAdapter } from '../../algorithms/sorting/quickSortHoareAdapter.js';

let cachedComparisonMetrics = null;

/**
 * Lazily computes default-input comparison metrics once directly from the
 * canonical Lomuto and Hoare adapters as the single source of truth.
 */
function getDefaultComparisonMetrics() {
  if (cachedComparisonMetrics) {
    return cachedComparisonMetrics;
  }

  const lomutoFinal = quickSortLomutoAdapter
    .generateFrames(quickSortLomutoAdapter.defaultInput)
    .at(-1);
  const hoareFinal = quickSortHoareAdapter
    .generateFrames(quickSortHoareAdapter.defaultInput)
    .at(-1);

  cachedComparisonMetrics = {
    input: [...quickSortLomutoAdapter.defaultInput],
    lomuto: {
      comparisons: lomutoFinal.stats.comparisons,
      swaps: lomutoFinal.stats.swaps,
      distinctSwaps: lomutoFinal.stats.custom.distinctSwaps,
      selfSwaps: lomutoFinal.stats.custom.selfSwaps,
      reads: lomutoFinal.stats.reads,
      writes: lomutoFinal.stats.writes,
      partitionCalls: lomutoFinal.stats.custom.partitionCalls,
      quickSortCalls: lomutoFinal.stats.custom.quickSortCalls,
      peakFrames: lomutoFinal.stats.custom.maxActiveQuickSortFrames,
    },
    hoare: {
      comparisons: hoareFinal.stats.comparisons,
      swaps: hoareFinal.stats.swaps,
      distinctSwaps: hoareFinal.stats.custom.distinctSwaps,
      selfSwaps: hoareFinal.stats.custom.selfSwaps,
      reads: hoareFinal.stats.reads,
      writes: hoareFinal.stats.writes,
      partitionCalls: hoareFinal.stats.custom.partitionCalls,
      quickSortCalls: hoareFinal.stats.custom.quickSortCalls,
      peakFrames: hoareFinal.stats.custom.maxActiveQuickSortFrames,
    },
  };

  return cachedComparisonMetrics;
}

const CONCEPT_ROWS = [
  {
    aspect: 'Pivot Selection',
    lomuto: 'Last element arr[high]',
    hoare: 'First element arr[low] (stored scalar)',
  },
  {
    aspect: 'Pointer Movement',
    lomuto: 'Unidirectional scan (j: low → high - 1, boundary i)',
    hoare: 'Bidirectional inward scan (i: low - 1 →, ← j: high + 1)',
  },
  {
    aspect: 'Return Semantics',
    lomuto: 'Finalized pivot index pi = i + 1 (pivot locked)',
    hoare: 'Split boundary j (not a finalized pivot position)',
  },
  {
    aspect: 'Recursive Boundaries',
    lomuto: '[low..pi - 1] and [pi + 1..high] (excludes pi)',
    hoare: '[low..j] and [j + 1..high] (includes j in left branch)',
  },
  {
    aspect: 'Swap Behavior',
    lomuto: 'Unconditional swap(&arr[i], &arr[j]) including i == j self-swaps + final pivot swap',
    hoare: 'Swaps only when i < j (0 self-swaps, no final pivot placement swap)',
  },
  {
    aspect: 'Duplicate Handling',
    lomuto: 'Places <= pivot left; all-equal inputs degrade to O(n²)',
    hoare: 'Strict < / > stops on duplicates, splitting all-equal inputs evenly in O(n log n)',
  },
  {
    aspect: 'Stability',
    lomuto: 'Not stable',
    hoare: 'Not stable',
  },
  {
    aspect: 'Complexity',
    lomuto: 'O(n log n) avg / O(n²) worst time • O(1) partition • O(log n)–O(n) stack',
    hoare: 'O(n log n) avg / O(n²) worst time • O(1) partition • O(log n)–O(n) stack',
  },
];

export const QuickSortComparisonPanel = memo(function QuickSortComparisonPanel({ activeScheme = 'hoare' }) {
  const [isOpen, setIsOpen] = useState(true);
  const metrics = useMemo(() => getDefaultComparisonMetrics(), []);

  const metricRows = [
    { label: 'Comparisons', lomuto: metrics.lomuto.comparisons, hoare: metrics.hoare.comparisons },
    { label: 'Total swaps', lomuto: metrics.lomuto.swaps, hoare: metrics.hoare.swaps },
    { label: 'Distinct-index swaps', lomuto: metrics.lomuto.distinctSwaps, hoare: metrics.hoare.distinctSwaps },
    { label: 'Self-swaps', lomuto: metrics.lomuto.selfSwaps, hoare: metrics.hoare.selfSwaps },
    { label: 'Logical reads', lomuto: metrics.lomuto.reads, hoare: metrics.hoare.reads },
    { label: 'Logical writes', lomuto: metrics.lomuto.writes, hoare: metrics.hoare.writes },
    { label: 'Partition calls', lomuto: metrics.lomuto.partitionCalls, hoare: metrics.hoare.partitionCalls },
    { label: 'Quick Sort calls', lomuto: metrics.lomuto.quickSortCalls, hoare: metrics.hoare.quickSortCalls },
    { label: 'Peak Quick Sort frames', lomuto: metrics.lomuto.peakFrames, hoare: metrics.hoare.peakFrames },
  ];

  const otherRoute =
    activeScheme === 'hoare'
      ? '/workspace/sorting/quick-sort-lomuto'
      : '/workspace/sorting/quick-sort-hoare';
  const otherLabel =
    activeScheme === 'hoare' ? 'Open Quick Sort (Lomuto)' : 'Open Quick Sort (Hoare)';

  return (
    <div
      data-testid="quicksort-comparison-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs"
    >
      <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border-b border-[#30363D]/40">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center space-x-2.5 text-left"
        >
          <GitCompare className="w-4 h-4 text-cyan-400 shrink-0" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Lomuto vs. Hoare Partition Comparison
          </h2>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-[#8B949E]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#8B949E]" />
          )}
        </button>

        <Link
          to={otherRoute}
          className="inline-flex items-center space-x-1 text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          <span>{otherLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {isOpen && (
        <div className="p-5 space-y-5 text-xs">
          {/* Conceptual Comparison */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-[#30363D] text-xs">
              <thead>
                <tr className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] text-[#8B949E]">
                  <th className="p-2.5 border border-[#30363D] font-semibold">Dimension</th>
                  <th
                    className={`p-2.5 border border-[#30363D] font-semibold ${
                      activeScheme === 'lomuto' ? 'text-indigo-300' : ''
                    }`}
                  >
                    Lomuto Partition {activeScheme === 'lomuto' ? '(Active)' : ''}
                  </th>
                  <th
                    className={`p-2.5 border border-[#30363D] font-semibold ${
                      activeScheme === 'hoare' ? 'text-cyan-300' : ''
                    }`}
                  >
                    Hoare Partition {activeScheme === 'hoare' ? '(Active)' : ''}
                  </th>
                </tr>
              </thead>
              <tbody>
                {CONCEPT_ROWS.map((row) => (
                  <tr key={row.aspect} className="border-t border-[#30363D]">
                    <td className="p-2.5 border border-[#30363D] font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] whitespace-nowrap">
                      {row.aspect}
                    </td>
                    <td className="p-2.5 border border-[#30363D] text-[#8B949E]">{row.lomuto}</td>
                    <td className="p-2.5 border border-[#30363D] text-[#8B949E]">{row.hoare}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Default Input Metrics Comparison */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                Default Input Execution Metrics ([{metrics.input.join(', ')}])
              </h3>
              <span className="text-[11px] font-mono text-[#8B949E]">
                Derived directly from canonical adapters
              </span>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="quicksort-metrics-comparison-table"
                className="w-full text-left font-mono text-xs border-collapse border border-[#30363D]"
              >
                <thead>
                  <tr className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] text-[#8B949E]">
                    <th className="p-2 border border-[#30363D] font-semibold">Metric</th>
                    <th className="p-2 border border-[#30363D] font-semibold text-right">Lomuto</th>
                    <th className="p-2 border border-[#30363D] font-semibold text-right">Hoare</th>
                  </tr>
                </thead>
                <tbody>
                  {metricRows.map((row) => (
                    <tr key={row.label} className="border-t border-[#30363D]">
                      <td className="p-2 border border-[#30363D] font-sans text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                        {row.label}
                      </td>
                      <td className="p-2 border border-[#30363D] text-right text-indigo-300">
                        {row.lomuto}
                      </td>
                      <td className="p-2 border border-[#30363D] text-right text-cyan-300">
                        {row.hoare}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-2.5 rounded-lg bg-indigo-500/5 border border-indigo-500/15 text-[11px] text-[#8B949E] flex items-start space-x-2">
              <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                <strong>Input-Specific Observation:</strong> Metric differences above reflect the
                specific input [{metrics.input.join(', ')}]. Neither scheme is universally faster on
                every input: Hoare performs fewer swaps/writes here (7 vs. 9 swaps) and avoids
                self-swaps, while Lomuto performs fewer comparisons (11 vs. 31) and excludes each
                finalized pivot from recursive subcalls.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
