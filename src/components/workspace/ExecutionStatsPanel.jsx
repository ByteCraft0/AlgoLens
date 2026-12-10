import { memo } from 'react';
import { Activity, Info, GitCompare, RefreshCw, Eye, Edit3, Layers, CheckCircle2 } from 'lucide-react';
import { CUSTOM_STAT_DESCRIPTORS } from '../../engine/sortingContract.js';
import { SEARCHING_STAT_DESCRIPTORS } from '../../engine/searchingDescriptors.js';
import { TWO_POINTER_STAT_DESCRIPTORS } from '../../engine/twoPointerDescriptors.js';

const FRAMEWORK_CUSTOM_KEYS = [
  'heapifyOps',
  'extractOps',
  'bucketDistributions',
  'digitPasses',
  'gapPasses',
  'prefixReversals',
  'networkStages',
  'cycleRotations',
  'frequencyUpdates',
  'prefixSumUpdates',
  'treeInsertions',
  'treeTraversals',
  'naturalRuns',
  'mergeOperations',
  'fallbackActivations',
  'insertionRanges',
];

const SEARCHING_SPECIFIC_KEYS = [
  'rangeReductions',
  'eliminatedElements',
  'candidateUpdates',
  'sentinelWrites',
  'blockJumps',
  'indexTableComparisons',
  'indexTableConstructionOps',
  'fibonacciUpdates',
  'recursiveCalls',
  'maxRecursionDepth',
  'bitwiseDecisions',
  'matrixRowMoves',
  'matrixColMoves',
];

export const ExecutionStatsPanel = memo(function ExecutionStatsPanel({
  stats = { comparisons: 0, swaps: 0, reads: 0, writes: 0 },
  complexity = {},
  currentStep = 0,
  totalSteps = 0,
  capabilities = null,
}) {
  const { comparisons = 0, swaps = 0, reads = 0, writes = 0, custom } = stats || {};
  const { time = {}, space = {}, explanation = '' } = complexity || {};
  const isSearching = Boolean(capabilities?.isSearching);
  const isTwoPointer = Boolean(capabilities?.isTwoPointer);
  const hasExtendedCustomMetrics = Boolean(
    custom && FRAMEWORK_CUSTOM_KEYS.some((key) => custom[key] !== undefined)
  );
  const tpCounterEntries = isTwoPointer && custom
    ? Object.entries(TWO_POINTER_STAT_DESCRIPTORS).filter(
        ([key, desc]) =>
          !desc.isStateValue &&
          !desc.isPreprocessing &&
          custom[key] !== undefined &&
          custom[key] !== null
      )
    : [];
  const tpStateEntries = isTwoPointer && custom
    ? Object.entries(TWO_POINTER_STAT_DESCRIPTORS).filter(
        ([key, desc]) =>
          desc.isStateValue && custom[key] !== undefined && custom[key] !== null
      )
    : [];
  const hasPreprocessingStats =
    isTwoPointer &&
    custom &&
    (custom.preprocessingComparisons > 0 || custom.preprocessingSwaps > 0);

  return (
    <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 shadow-xs space-y-4">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#30363D]/40 pb-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <Activity className="w-4 h-4 text-indigo-400" />
          <span>Execution Statistics</span>
        </h3>
        <span className="text-[11px] font-mono text-[#8B949E]">
          Step {Math.max(0, currentStep + 1)} / {Math.max(1, totalSteps)}
        </span>
      </div>

      {/* Measured Operation Counters */}
      <div>
        <div className="text-[11px] font-semibold text-[#8B949E] uppercase tracking-wider mb-2">
          Measured Discrete Operations
        </div>
        {isSearching ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
                <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
                  <span>Probes</span>
                  <Activity className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  {custom?.probes ?? 0}
                </div>
              </div>

              <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
                <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
                  <span>Target Comparisons</span>
                  <GitCompare className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  {custom?.targetComparisons ?? comparisons}
                </div>
              </div>

              <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
                <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
                  <span>{capabilities?.matrixView ? 'Matrix Reads' : 'Array Reads'}</span>
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  {reads}
                </div>
              </div>

              <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
                <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
                  <span>Iterations</span>
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                </div>
                <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  {custom?.iterations ?? 0}
                </div>
              </div>
            </div>

            {custom && SEARCHING_SPECIFIC_KEYS.some((key) => custom[key] !== undefined) && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                {SEARCHING_SPECIFIC_KEYS.map((key) => {
                  if (custom[key] === undefined) return null;
                  const descriptor = SEARCHING_STAT_DESCRIPTORS[key] || { label: key };
                  return (
                    <div
                      key={key}
                      data-testid={`searching-stat-${key}`}
                      className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between"
                    >
                      <span className="text-[11px] text-[#8B949E]">{descriptor.label}</span>
                      <span className="font-mono font-bold text-xs text-cyan-300">{custom[key]}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
        <>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* Comparisons */}
          <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
            <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
              <span>Comparisons</span>
              <GitCompare className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              {comparisons}
            </div>
          </div>

          {/* Swaps */}
          <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
            <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
              <span>Swaps</span>
              <RefreshCw className="w-3.5 h-3.5 text-pink-400" />
            </div>
            <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              {swaps}
            </div>
          </div>

          {/* Reads */}
          <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
            <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
              <span>Reads</span>
              <Eye className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              {reads}
            </div>
          </div>

          {/* Writes */}
          <div className="bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-2.5">
            <div className="flex items-center justify-between text-[#8B949E] text-[10px] mb-1">
              <span>Writes</span>
              <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="text-lg font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              {writes}
            </div>
          </div>
        </div>

        {isTwoPointer && tpCounterEntries.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {tpCounterEntries.map(([key, desc]) => (
              <div
                key={key}
                data-testid={`tp-stat-counter-${key}`}
                className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between"
              >
                <span className="text-[11px] text-[#8B949E]">{desc.label}</span>
                <span className="font-mono font-bold text-xs text-cyan-300">{custom[key]}</span>
              </div>
            ))}
          </div>
        )}

        {isTwoPointer && tpStateEntries.length > 0 && (
          <div className="mt-2 pt-2 border-t border-[#30363D]/40">
            <div className="text-[10px] font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
              Current / Best State Values
            </div>
            <div className="grid grid-cols-2 gap-2">
              {tpStateEntries.map(([key, desc]) => (
                <div
                  key={key}
                  data-testid={`tp-stat-state-${key}`}
                  className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-emerald-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between"
                >
                  <span className="text-[11px] text-[#8B949E]">{desc.label}</span>
                  <span className="font-mono font-bold text-xs text-emerald-300">{custom[key]}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasPreprocessingStats && (
          <div
            data-testid="tp-preprocessing-stats"
            className="mt-2 pt-2 border-t border-[#30363D]/40"
          >
            <div className="text-[10px] font-semibold text-amber-300 light:text-amber-700 uppercase tracking-wider mb-1.5">
              Stage 1 Preprocessing Sort Costs (Separate from Search)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#0D1117] light:bg-[#F6F8FA] border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] text-[#8B949E]">Sort Comparisons</span>
                <span className="font-mono font-bold text-xs text-amber-300 light:text-amber-700">
                  {custom.preprocessingComparisons ?? 0}
                </span>
              </div>
              <div className="bg-[#0D1117] light:bg-[#F6F8FA] border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-[11px] text-[#8B949E]">Sort Swaps / Shifts</span>
                <span className="font-mono font-bold text-xs text-amber-300 light:text-amber-700">
                  {custom.preprocessingSwaps ?? 0}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Algorithm-Specific Metrics (Iterative, Recursive & Framework Extensions) */}
        {custom &&
          (custom.passes !== undefined ||
            custom.sortedCount !== undefined ||
            custom.candidateUpdates !== undefined ||
            custom.shifts !== undefined ||
            custom.keyInsertions !== undefined ||
            custom.mergeSortCalls !== undefined ||
            custom.quickSortCalls !== undefined ||
            custom.heapifyCalls !== undefined ||
            hasExtendedCustomMetrics) && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {custom.passes !== undefined && (
              <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-[11px] text-[#8B949E]">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Passes Completed</span>
                </div>
                <div className="font-mono font-bold text-xs text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  {custom.passes}
                </div>
              </div>
            )}
            {custom.shifts !== undefined && (
              <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-[11px] text-[#8B949E]">
                  <RefreshCw className="w-3.5 h-3.5 text-pink-400" />
                  <span>Element Shifts</span>
                </div>
                <div className="font-mono font-bold text-xs text-pink-400">
                  {custom.shifts}
                </div>
              </div>
            )}
            {custom.keyInsertions !== undefined && (
              <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-[11px] text-[#8B949E]">
                  <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Key Insertions</span>
                </div>
                <div className="font-mono font-bold text-xs text-cyan-400">
                  {custom.keyInsertions}
                </div>
              </div>
            )}
            {custom.mergeSortCalls !== undefined && (
              <>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Main Reads / Writes</span>
                  <span className="font-mono font-bold text-xs text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                    {custom.mainArrayReads} / {custom.mainArrayWrites}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Aux Reads / Writes</span>
                  <span className="font-mono font-bold text-xs text-cyan-400">
                    {custom.auxArrayReads} / {custom.auxArrayWrites}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">mergeSort() Calls</span>
                  <span className="font-mono font-bold text-xs text-indigo-400">
                    {custom.mergeSortCalls}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">merge() Ops / Base Cases</span>
                  <span className="font-mono font-bold text-xs text-amber-400">
                    {custom.mergeOperations} / {custom.baseCases}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Max Frames / Depth</span>
                  <span className="font-mono font-bold text-xs text-indigo-300">
                    {custom.maxActiveMergeSortFrames} / {custom.maxRecursionDepth}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Temp Alloc / Free</span>
                  <span className="font-mono font-bold text-xs text-emerald-400">
                    {custom.tempAllocations} / {custom.tempDeallocations}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Current Aux Memory</span>
                  <span className="font-mono font-bold text-xs text-cyan-300">
                    {custom.currentAuxElements} ({custom.currentAuxBytes} B)
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Peak Aux Memory</span>
                  <span className="font-mono font-bold text-xs text-amber-300">
                    {custom.peakAuxElements} ({custom.peakAuxBytes} B)
                  </span>
                </div>
              </>
            )}
            {custom.quickSortCalls !== undefined && (
              <>
                {custom.leftComparisons !== undefined ? (
                  <>
                    <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-[#8B949E]">Left / Right Comparisons</span>
                      <span className="font-mono font-bold text-xs text-amber-300">
                        {custom.leftComparisons} / {custom.rightComparisons}
                      </span>
                    </div>
                    <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-[#8B949E]">Crossing Checks</span>
                      <span className="font-mono font-bold text-xs text-cyan-300">
                        {custom.crossingChecks}
                      </span>
                    </div>
                    <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-[#8B949E]">Reads (Piv / Scan / Swap)</span>
                      <span className="font-mono font-bold text-xs text-indigo-300">
                        {custom.pivotReads} / {custom.scanComparisonReads} / {custom.swapReads}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                    <span className="text-[11px] text-[#8B949E]">Reads (Piv / Cmp / Swap)</span>
                    <span className="font-mono font-bold text-xs text-indigo-300">
                      {custom.pivotReads} / {custom.comparisonReads} / {custom.swapReads}
                    </span>
                  </div>
                )}
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Swaps (Distinct / Self)</span>
                  <span className="font-mono font-bold text-xs text-pink-400">
                    {custom.distinctSwaps} / {custom.selfSwaps}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">quickSort() / partition()</span>
                  <span className="font-mono font-bold text-xs text-indigo-400">
                    {custom.quickSortCalls} / {custom.partitionCalls}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Base Cases (1-Elem / Empty)</span>
                  <span className="font-mono font-bold text-xs text-cyan-400">
                    {custom.singletonBaseCases} / {custom.emptyBaseCases}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Max QS Frames / Depth</span>
                  <span className="font-mono font-bold text-xs text-indigo-300">
                    {custom.maxActiveQuickSortFrames} / {custom.maxRecursionDepth}
                  </span>
                </div>
                {custom.pivotPlacements !== undefined && (
                  <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                    <span className="text-[11px] text-[#8B949E]">Pivots Placed / Finalized</span>
                    <span className="font-mono font-bold text-xs text-purple-300">
                      {custom.pivotPlacements} / {custom.finalizedPivotCount}
                    </span>
                  </div>
                )}
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Aux Array Allocations</span>
                  <span className="font-mono font-bold text-xs text-emerald-400">
                    {custom.auxiliaryAllocations} (O(1) partition)
                  </span>
                </div>
              </>
            )}
            {custom.heapifyCalls !== undefined && (
              <>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">heapify() (Top / Rec)</span>
                  <span className="font-mono font-bold text-xs text-indigo-400">
                    {custom.heapifyCalls} ({custom.topLevelHeapifyCalls} / {custom.recursiveHeapifyCalls})
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Build Iters / Extractions</span>
                  <span className="font-mono font-bold text-xs text-amber-300">
                    {custom.buildIterations} / {custom.extractions}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Swaps (Heapify / Extract)</span>
                  <span className="font-mono font-bold text-xs text-pink-400">
                    {custom.heapifySwaps} / {custom.extractionSwaps}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Swaps (Distinct / Self)</span>
                  <span className="font-mono font-bold text-xs text-pink-300">
                    {custom.distinctSwaps} / {custom.selfSwaps}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Peak Heapify / Rec Depth</span>
                  <span className="font-mono font-bold text-xs text-cyan-300">
                    {custom.maxActiveHeapifyFrames} / {custom.maxHeapifyRecursionDepth}
                  </span>
                </div>
                <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-[#8B949E]">Peak Total Stack / Aux Alloc</span>
                  <span className="font-mono font-bold text-xs text-emerald-400">
                    {custom.maxTotalStackFrames} / {custom.auxiliaryAllocations} (O(log n))
                  </span>
                </div>
              </>
            )}
            {custom.sortedCount !== undefined && (
              <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-[11px] text-[#8B949E]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{custom.shifts !== undefined ? 'Sorted Prefix' : 'Finalized In-Place'}</span>
                </div>
                <div className="font-mono font-bold text-xs text-emerald-400">
                  {custom.sortedCount}
                </div>
              </div>
            )}
            {custom.candidateUpdates !== undefined && (
              <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-[11px] text-[#8B949E]">
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  <span>Candidate Updates</span>
                </div>
                <div className="font-mono font-bold text-xs text-amber-400">
                  {custom.candidateUpdates}
                </div>
              </div>
            )}
            {FRAMEWORK_CUSTOM_KEYS.map((key) => {
              if (custom[key] === undefined) return null;
              const descriptor = CUSTOM_STAT_DESCRIPTORS[key] || { label: key };
              return (
                <div
                  key={key}
                  data-testid={`custom-stat-${key}`}
                  className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between"
                >
                  <span className="text-[11px] text-[#8B949E]">{descriptor.label}</span>
                  <span className="font-mono font-bold text-xs text-cyan-300">{custom[key]}</span>
                </div>
              );
            })}
            {custom.unsortedCount !== undefined && (
              <div className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-[11px] text-[#8B949E]">
                  <Activity className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Remaining Unsorted</span>
                </div>
                <div className="font-mono font-bold text-xs text-indigo-400">
                  {custom.unsortedCount}
                </div>
              </div>
            )}
          </div>
        )}
        </>
        )}
      </div>

      {/* Asymptotic Complexity (Theoretical vs Measured) */}
      <div className="border-t border-[#30363D]/40 pt-3">
        <div className="text-[11px] font-semibold text-[#8B949E] uppercase tracking-wider mb-2 flex items-center justify-between">
          <span>Theoretical Asymptotic Complexity</span>
          <span className="text-[10px] font-normal normal-case text-indigo-400">
            Independent of hardware speed
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E]">Best Time (Ω)</div>
            <div className="font-mono font-bold text-emerald-400 text-sm mt-0.5">
              {time?.best || '—'}
            </div>
          </div>

          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E]">Average Time (Θ)</div>
            <div className="font-mono font-bold text-amber-400 text-sm mt-0.5">
              {time?.average || '—'}
            </div>
          </div>

          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E]">Worst Time (O)</div>
            <div className="font-mono font-bold text-rose-400 text-sm mt-0.5">
              {time?.worst || '—'}
            </div>
          </div>

          <div className="p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D]">
            <div className="text-[10px] text-[#8B949E]">Auxiliary Space</div>
            <div className="font-mono font-bold text-cyan-400 text-sm mt-0.5">
              {space?.auxiliary || '—'}
            </div>
          </div>
        </div>

        {explanation && (
          <p className="mt-2.5 text-[11px] text-[#8B949E] leading-relaxed">
            {explanation}
          </p>
        )}
      </div>

      {/* Educational Notice */}
      <div className="p-2.5 rounded-lg bg-indigo-500/5 border border-indigo-500/15 text-[11px] text-[#8B949E] flex items-start space-x-2">
        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <span>
          <strong>Educational Distinction:</strong> Operation counts above count actual discrete
          comparisons and memory modifications. Animation pace or wall-clock duration is strictly
          for visual comprehension and is not a benchmark of machine execution time.
        </span>
      </div>
    </div>
  );
});
