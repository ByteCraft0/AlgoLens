import { CheckCircle2, XCircle, Clock, MapPin } from 'lucide-react';
import { SearchResultType } from '../engine/searchingContract.js';

/**
 * SearchResultPanel
 * Displays normalized search outcome semantics: exact match, first/last occurrence,
 * insertion boundary [0..n], 2D matrix coordinate (row, col), or not found.
 */
export function SearchResultPanel({ searchResult = null, stats = null }) {
  if (!searchResult) return null;

  const {
    status = 'pending',
    found = false,
    index,
    row,
    column,
    insertionIndex,
    resultType,
    target,
    matchedValue,
  } = searchResult;

  const custom = stats?.custom || {};
  const probes = typeof custom.probes === 'number' ? custom.probes : 0;
  const comparisons =
    typeof custom.targetComparisons === 'number'
      ? custom.targetComparisons
      : typeof stats?.comparisons === 'number'
        ? stats.comparisons
        : 0;

  const isBoundary = status === 'boundary-found';
  const isFound = status === 'found';
  const isNotFound = status === 'not-found';

  let statusBadgeClass = 'bg-[#0D1117] text-[#8B949E] border-[#30363D]';
  let statusText = 'Searching...';
  let StatusIcon = Clock;

  if (isFound) {
    statusBadgeClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    statusText =
      resultType === SearchResultType.FIRST_OCCURRENCE
        ? 'First Occurrence Found'
        : resultType === SearchResultType.LAST_OCCURRENCE
          ? 'Last Occurrence Found'
          : resultType === SearchResultType.MATRIX_COORDINATE
            ? 'Coordinate Found'
            : 'Target Found';
    StatusIcon = CheckCircle2;
  } else if (isBoundary) {
    statusBadgeClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    statusText = 'Insertion Boundary Located';
    StatusIcon = MapPin;
  } else if (isNotFound) {
    statusBadgeClass = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    statusText = 'Not Found';
    StatusIcon = XCircle;
  }

  return (
    <div
      data-testid="search-result-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3.5 shadow-xs space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/40 pb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          Search Result Contract
        </span>
        <span
          data-testid="search-result-status"
          className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${statusBadgeClass}`}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          <span>{statusText}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Target</div>
          <div className="font-bold text-indigo-400">{target}</div>
        </div>

        {row !== undefined || column !== undefined ? (
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
            <div className="text-[10px] text-[#8B949E]">Coordinate</div>
            <div
              data-testid="search-result-coordinate"
              className={`font-bold ${found ? 'text-emerald-400' : 'text-[#8B949E]'}`}
            >
              {row !== null && column !== null ? `(${row}, ${column})` : '—'}
            </div>
          </div>
        ) : insertionIndex !== undefined ? (
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
            <div className="text-[10px] text-[#8B949E]">Insertion Boundary</div>
            <div
              data-testid="search-result-insertion-index"
              className={`font-bold ${isBoundary ? 'text-emerald-400' : 'text-[#8B949E]'}`}
            >
              {insertionIndex !== null && insertionIndex !== undefined ? insertionIndex : '—'}
            </div>
          </div>
        ) : (
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
            <div className="text-[10px] text-[#8B949E]">Result Index</div>
            <div
              data-testid="search-result-index"
              className={`font-bold ${found ? 'text-emerald-400' : 'text-[#8B949E]'}`}
            >
              {index !== null && index !== undefined ? index : isNotFound ? '-1' : '—'}
            </div>
          </div>
        )}

        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Matched Value</div>
          <div className="font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {matchedValue !== null && matchedValue !== undefined ? matchedValue : '—'}
          </div>
        </div>

        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Total Probes</div>
          <div className="font-bold text-cyan-400">{probes}</div>
        </div>

        <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <div className="text-[10px] text-[#8B949E]">Comparisons</div>
          <div className="font-bold text-amber-400">{comparisons}</div>
        </div>
      </div>
    </div>
  );
}
