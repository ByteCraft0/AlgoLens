import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useVisualizationEngine } from '../../hooks/useVisualizationEngine.js';
import { PlaybackControls } from '../controls/PlaybackControls.jsx';
import { ArrayVisualizer } from '../../visualizers/ArrayVisualizer.jsx';
import { RecursionTreeVisualizer } from '../../visualizers/RecursionTreeVisualizer.jsx';
import { CallStackPanel } from '../../visualizers/CallStackPanel.jsx';
import { AuxiliaryArraysPanel } from '../../visualizers/AuxiliaryArraysPanel.jsx';
import { PartitionInfoPanel } from '../../visualizers/PartitionInfoPanel.jsx';
import { TreeHeapVisualizer } from '../../visualizers/TreeHeapVisualizer.jsx';
import { BucketVisualizer } from '../../visualizers/BucketVisualizer.jsx';
import { SortingNetworkVisualizer } from '../../visualizers/SortingNetworkVisualizer.jsx';
import {
  resolveAdapterCapabilities,
  resolveInputConstraints,
} from '../../engine/sortingContract.js';
import {
  resolveSearchingCapabilities,
  resolveSearchingInputConstraints,
} from '../../engine/searchingDescriptors.js';
import {
  resolveTwoPointerCapabilities,
  resolveTwoPointerInputConstraints,
} from '../../engine/twoPointerDescriptors.js';
import {
  getAvailableSortingEntries,
  getPlannedSortingEntries,
} from '../../algorithms/sorting/sortingCatalogue.js';
import { getAvailableSearchingEntries } from '../../algorithms/searching/searchingIndex.js';
import { SourceCodePanel } from './SourceCodePanel.jsx';
import { ExecutionBackendControl } from './ExecutionBackendControl.jsx';
import { ExecutionStatsPanel } from './ExecutionStatsPanel.jsx';
import { InputConfigPanel } from './InputConfigPanel.jsx';
import { EducationalDetailsPanel } from './EducationalDetailsPanel.jsx';
import { QuickSortComparisonPanel } from './QuickSortComparisonPanel.jsx';
import { WorkspaceShell } from './WorkspaceShell.jsx';
import { LazyMemoryExecutionTab } from '../hardware/LazyMemoryExecutionTab.jsx';
import { recordStoredActivity } from '../../services/storageService.js';
import { AlertCircle, Info, Terminal } from 'lucide-react';

const LazySearchingInputConfigPanel = lazy(() =>
  import('./SearchingInputConfigPanel.jsx').then((m) => ({
    default: m.SearchingInputConfigPanel,
  }))
);
const LazySearchRangePanel = lazy(() =>
  import('../../visualizers/SearchRangePanel.jsx').then((m) => ({
    default: m.SearchRangePanel,
  }))
);
const LazySearchResultPanel = lazy(() =>
  import('../../visualizers/SearchResultPanel.jsx').then((m) => ({
    default: m.SearchResultPanel,
  }))
);
const LazySearchBlockVisualizer = lazy(() =>
  import('../../visualizers/SearchBlockVisualizer.jsx').then((m) => ({
    default: m.SearchBlockVisualizer,
  }))
);
const LazySearchFormulaPanel = lazy(() =>
  import('../../visualizers/SearchFormulaPanel.jsx').then((m) => ({
    default: m.SearchFormulaPanel,
  }))
);
const LazyMatrixVisualizer = lazy(() =>
  import('../../visualizers/MatrixVisualizer.jsx').then((m) => ({
    default: m.MatrixVisualizer,
  }))
);
const LazyTwoPointerInputConfigPanel = lazy(() =>
  import('./TwoPointerInputConfigPanel.jsx').then((m) => ({
    default: m.TwoPointerInputConfigPanel,
  }))
);
const LazyTwoPointerHeaderSwitcher = lazy(() =>
  import('./TwoPointerWorkspaceAddon.jsx').then((m) => ({
    default: m.TwoPointerHeaderSwitcher,
  }))
);
const LazyTwoPointerVisualizerGroup = lazy(() =>
  import('./TwoPointerWorkspaceAddon.jsx').then((m) => ({
    default: m.TwoPointerVisualizerGroup,
  }))
);

function getOpBadgeClass(opType) {
  switch (opType) {
    case 'compare':
    case 'target-compare':
    case 'probe':
    case 'sum-eval':
    case 'area-eval':
    case 'duplicate-skip':
      return 'bg-amber-400/15 text-amber-400 light:text-amber-700 border-amber-400/30';
    case 'swap':
    case 'shift':
    case 'reverse':
    case 'partition-step':
    case 'zero-fill':
      return 'bg-pink-400/15 text-pink-400 light:text-pink-700 border-pink-400/30';
    case 'highlight':
    case 'read':
    case 'call':
    case 'divide':
    case 'copy':
    case 'traverse':
    case 'gap-change':
    case 'boundary-update':
    case 'stage-transition':
    case 'range-update':
    case 'block-jump':
    case 'matrix-move':
    case 'pointer-init':
    case 'pointer-move':
    case 'sort-step':
      return 'bg-indigo-400/15 text-indigo-400 light:text-indigo-700 border-indigo-400/30';
    case 'write':
    case 'insert':
    case 'candidate':
    case 'allocate':
    case 'merge':
    case 'count':
    case 'distribute':
    case 'collect':
    case 'extract':
    case 'water-calc':
    case 'compact-write':
      return 'bg-cyan-400/15 text-cyan-400 light:text-cyan-700 border-cyan-400/30';
    case 'pivot':
    case 'candidate-update':
    case 'match-record':
      return 'bg-purple-400/15 text-purple-300 light:text-purple-700 border-purple-400/30';
    case 'free':
    case 'not-found':
      return 'bg-rose-400/15 text-rose-400 light:text-rose-700 border-rose-400/30';
    case 'return':
    case 'finalize':
    case 'complete':
    case 'found':
    case 'boundary-found':
      return 'bg-emerald-400/15 text-emerald-400 light:text-emerald-700 border-emerald-400/30';
    default:
      return 'bg-[#30363D] light:bg-[#EAEEF2] text-[#E6EDF3] light:text-[#1F2328] border-[#30363D] light:border-[#D0D7DE]';
  }
}

export function AlgorithmWorkspace({ adapter }) {
  const navigate = useNavigate();
  const {
    engine,
    state,
    loadError,
    togglePlay,
    nextStep,
    prevStep,
    goToStep,
    restart,
    setSpeed,
    setInput,
  } = useVisualizationEngine(adapter, adapter?.defaultInput);

  const [highlightedTreeArrayIndex, setHighlightedTreeArrayIndex] = useState(null);
  const [showPlannedMenu, setShowPlannedMenu] = useState(false);

  const handleSelectArrayIndex = useCallback((idx) => {
    setHighlightedTreeArrayIndex((prev) => (prev === idx ? null : idx));
  }, []);

  const handleApplyInput = useCallback(
    (newInput) => {
      setInput(newInput);
    },
    [setInput]
  );

  const availableSortingList = useMemo(() => getAvailableSortingEntries(), []);
  const plannedSortingList = useMemo(() => getPlannedSortingEntries(), []);
  const availableSearchingList = useMemo(() => getAvailableSearchingEntries(), []);

  const learnElement = useMemo(() => {
    if (!adapter) return null;
    if (adapter.educationalDetails) {
      return (
        <EducationalDetailsPanel
          educationalDetails={adapter.educationalDetails}
          complexity={adapter.complexity}
          name={adapter.name}
        />
      );
    }
    return (
      <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 space-y-2.5 text-sm text-[#8B949E] light:text-slate-600">
        <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">{adapter.name}</h2>
        <p>{adapter.description}</p>
      </div>
    );
  }, [adapter]);

  const badges = useMemo(() => {
    if (!adapter) return [];
    return [
      `${adapter.category} • ${adapter.subCategory || adapter.dataStructureType}`,
      ...(adapter.isDemonstration ? ['Phase 00 Demonstration'] : []),
    ];
  }, [adapter]);

  // Record genuine activity when workspace is loaded
  useEffect(() => {
    setHighlightedTreeArrayIndex(null);
    if (adapter) {
      recordStoredActivity({
        id: adapter.id,
        title: adapter.name,
        category: adapter.category,
      });
    }
  }, [adapter]);

  if (!adapter) {
    return (
      <div className="p-8 text-center text-sm text-[#8B949E]">
        No algorithm adapter specified.
      </div>
    );
  }

  const currentFrame = state?.currentFrame;
  const rawCategory = String(adapter.category || '').toLowerCase();
  const isSearching = rawCategory === 'searching';
  const isTwoPointer = rawCategory === 'two-pointers';
  const isSorting = rawCategory === 'sorting';

  const workspaceCategoryKey = isSearching
    ? 'searching'
    : isTwoPointer
      ? 'twoPointers'
      : 'sorting';
  const workspaceCategoryLabel = isSearching
    ? 'Searching'
    : isTwoPointer
      ? 'Two Pointers'
      : isSorting
        ? 'Sorting'
        : adapter.category || 'Arrays';
  const explorerPath = isSearching
    ? '/workspace/searching/explorer'
    : isTwoPointer
      ? '/workspace/two-pointers/explorer'
      : isSorting
        ? '/workspace/sorting/explorer'
        : '/library';
  const labPath = isSearching
    ? '/workspace/searching/compare'
    : isTwoPointer
      ? '/workspace/two-pointers/compare'
      : isSorting
        ? '/workspace/sorting/compare'
        : null;

  const recursionMeta = currentFrame?.metadata?.recursion || null;
  const partitionMeta = currentFrame?.metadata?.partition || null;
  const treeHeapMeta = currentFrame?.metadata?.treeHeap || null;
  const bucketMeta = currentFrame?.metadata?.buckets || null;
  const networkMeta = currentFrame?.metadata?.sortingNetwork || null;
  const auxiliaryMeta = currentFrame?.metadata?.auxiliary || recursionMeta?.auxiliary || null;
  const searchMeta = currentFrame?.metadata?.search || null;
  const searchResultMeta = currentFrame?.metadata?.searchResult || null;
  const searchBlocksMeta = currentFrame?.metadata?.searchBlocks || null;
  const searchFormulaMeta = currentFrame?.metadata?.searchFormula || null;
  const matrixMeta = currentFrame?.metadata?.matrix || null;
  const twoPointerMeta = currentFrame?.metadata?.twoPointer || null;
  const twoPointerResultMeta = currentFrame?.metadata?.twoPointerResult || null;

  const capabilities = isSearching
    ? resolveSearchingCapabilities(adapter, currentFrame)
    : isTwoPointer
      ? resolveTwoPointerCapabilities(adapter, currentFrame)
      : resolveAdapterCapabilities(adapter, currentFrame);
  const inputConstraints = isSearching
    ? resolveSearchingInputConstraints(adapter)
    : isTwoPointer
      ? resolveTwoPointerInputConstraints(adapter)
      : resolveInputConstraints(adapter);

  const switcherElement = isSearching ? (
    <div className="flex flex-wrap items-center gap-1 bg-[#0D1117] dark:bg-[#0D1117] light:bg-slate-100 p-1 rounded-lg border border-[#2B313A] light:border-slate-200">
      <span className="text-[11px] text-[#8B949E] px-2 hidden sm:inline">Module:</span>
      {[
        ['linear-search', 'Linear'],
        ['binary-search-iterative', 'Binary (Iter)'],
        ['binary-search-recursive', 'Binary (Rec)'],
        ['sorted-matrix-search', '2D Matrix'],
      ].map(([id, label]) => (
        <Link
          key={id}
          to={`/workspace/searching/${id}`}
          className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
            adapter.id === id
              ? 'bg-cyan-500 text-[#0D1117] font-bold shadow-xs'
              : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-white'
          }`}
        >
          {label}
        </Link>
      ))}
      <select
        aria-label="Switch searching algorithm"
        data-testid="searching-algorithm-select"
        value={adapter.id}
        onChange={(e) => navigate(`/workspace/searching/${e.target.value}`)}
        className="px-2 py-1 rounded-md text-xs font-mono bg-[#161B22] light:bg-white border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 focus:border-cyan-500 focus:outline-hidden"
      >
        {availableSearchingList.map((entry) => (
          <option key={entry.id} value={entry.slug}>
            {entry.name}
          </option>
        ))}
      </select>
      <Link
        to="/workspace/searching/explorer"
        className="px-2.5 py-1 rounded-md text-xs font-mono bg-emerald-500/10 text-emerald-300 light:text-emerald-700 border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
      >
        Explorer ({availableSearchingList.length})
      </Link>
      <Link
        to="/workspace/searching/compare"
        className="px-2.5 py-1 rounded-md text-xs font-mono bg-cyan-500/10 text-cyan-300 light:text-cyan-700 border border-cyan-500/25 hover:bg-cyan-500/20 transition-colors"
      >
        Compare Lab
      </Link>
    </div>
  ) : isTwoPointer ? (
    <Suspense fallback={null}>
      <LazyTwoPointerHeaderSwitcher adapterId={adapter.id} />
    </Suspense>
  ) : isSorting ? (
    <div className="flex flex-wrap items-center gap-1 bg-[#0D1117] dark:bg-[#0D1117] light:bg-slate-100 p-1 rounded-lg border border-[#2B313A] light:border-slate-200">
      <span className="text-[11px] text-[#8B949E] px-2 hidden sm:inline">Module:</span>
      {[
        ['bubble-sort', 'Bubble Sort'],
        ['selection-sort', 'Selection Sort'],
        ['insertion-sort', 'Insertion Sort'],
        ['merge-sort', 'Merge Sort'],
        ['quick-sort-lomuto', 'Quick Sort (Lomuto)'],
        ['quick-sort-hoare', 'Quick Sort (Hoare)'],
        ['heap-sort', 'Heap Sort'],
      ].map(([id, label]) => (
        <Link
          key={id}
          to={`/workspace/sorting/${id}`}
          className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
            adapter.id === id
              ? 'bg-cyan-500 text-[#0D1117] font-bold shadow-xs'
              : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-white'
          }`}
        >
          {label}
        </Link>
      ))}
      <select
        aria-label="Switch sorting algorithm"
        data-testid="sorting-algorithm-select"
        value={adapter.id}
        onChange={(e) => navigate(`/workspace/sorting/${e.target.value}`)}
        className="px-2 py-1 rounded-md text-xs font-mono bg-[#161B22] light:bg-white border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 focus:border-cyan-500 focus:outline-hidden"
      >
        {availableSortingList.map((entry) => (
          <option key={entry.id} value={entry.slug}>
            {entry.name}
          </option>
        ))}
      </select>
      <Link
        to="/workspace/sorting/explorer"
        className="px-2.5 py-1 rounded-md text-xs font-mono bg-emerald-500/10 text-emerald-300 light:text-emerald-700 border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
      >
        Explorer ({availableSortingList.length})
      </Link>
      <Link
        to="/workspace/sorting/compare"
        className="px-2.5 py-1 rounded-md text-xs font-mono bg-cyan-500/10 text-cyan-300 light:text-cyan-700 border border-cyan-500/25 hover:bg-cyan-500/20 transition-colors"
      >
        Compare Lab
      </Link>
      {plannedSortingList.length > 0 && (
        <button
          type="button"
          onClick={() => setShowPlannedMenu((prev) => !prev)}
          data-testid="planned-sorting-toggle"
          className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors border ${
            showPlannedMenu
              ? 'bg-amber-500/15 text-amber-300 light:text-amber-700 border-amber-500/30'
              : 'text-[#8B949E] border-transparent hover:text-amber-300 light:hover:text-amber-700 hover:bg-[#1C2128] light:hover:bg-slate-200'
          }`}
        >
          Planned ({plannedSortingList.length})
        </button>
      )}
    </div>
  ) : null;

  const noticeElement =
    adapter.isDemonstration ||
    loadError ||
    (isSorting && showPlannedMenu && plannedSortingList.length > 0) ? (
      <div className="space-y-3">
        {adapter.isDemonstration && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 light:text-amber-900 flex items-start space-x-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Demonstration Notice:</strong> This workspace demonstrates the deterministic
              execution engine contract, state transitions, comparison highlighting, and swap frames.
              Full production algorithms (e.g. Bubble Sort, Quick Sort) are available across all 10 curriculum hubs.
            </div>
          </div>
        )}

        {isSorting && showPlannedMenu && plannedSortingList.length > 0 && (
          <div
            data-testid="planned-sorting-catalogue-strip"
            className="p-3 rounded-xl bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 space-y-2"
          >
            <div className="text-[11px] font-mono text-[#8B949E]">
              Planned Sorting Curriculum ({plannedSortingList.length} upcoming algorithms):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {plannedSortingList.map((item) => (
                <Link
                  key={item.id}
                  to={`/workspace/sorting/${item.slug}`}
                  className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#161B22] light:bg-white border border-[#2B313A] light:border-slate-200 text-[#8B949E] hover:text-amber-300 light:hover:text-amber-700"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {loadError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 light:text-rose-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}
      </div>
    ) : null;

  const canvasElement = (
    <div className="space-y-4">
      {capabilities.matrixView && (
        <Suspense fallback={null}>
          <LazyMatrixVisualizer state={currentFrame?.state || []} matrixMeta={matrixMeta} />
        </Suspense>
      )}

      {isTwoPointer && (
        <Suspense fallback={null}>
          <LazyTwoPointerVisualizerGroup
            slot="above-array"
            capabilities={capabilities}
            state={currentFrame?.state || []}
            twoPointerMeta={twoPointerMeta}
            twoPointerResultMeta={twoPointerResultMeta}
          />
        </Suspense>
      )}

      {capabilities.arrayView && (
        <ArrayVisualizer
          state={currentFrame?.state || []}
          activeIds={currentFrame?.activeIds || []}
          comparisonIds={currentFrame?.comparisonIds || []}
          modifiedIds={currentFrame?.modifiedIds || []}
          finalizedIds={currentFrame?.finalizedIds || []}
          candidateIds={currentFrame?.candidateIds || []}
          operationType={currentFrame?.operationType || null}
          metadata={currentFrame?.metadata || null}
          showViewToggle={capabilities.cellViewToggle}
          selectedIndex={highlightedTreeArrayIndex}
          onSelectIndex={handleSelectArrayIndex}
        />
      )}

      {isTwoPointer && (
        <Suspense fallback={null}>
          <LazyTwoPointerVisualizerGroup
            slot="below-array"
            capabilities={capabilities}
            state={currentFrame?.state || []}
            twoPointerMeta={twoPointerMeta}
            twoPointerResultMeta={twoPointerResultMeta}
          />
        </Suspense>
      )}

      {capabilities.searchResult && searchResultMeta && (
        <Suspense fallback={null}>
          <LazySearchResultPanel searchResult={searchResultMeta} stats={currentFrame?.stats} />
        </Suspense>
      )}

      {capabilities.searchRange && searchMeta && (
        <Suspense fallback={null}>
          <LazySearchRangePanel
            searchMeta={searchMeta}
            arrayLength={Array.isArray(currentFrame?.state) ? currentFrame.state.length : 0}
          />
        </Suspense>
      )}

      {capabilities.searchBlocks && searchBlocksMeta && (
        <Suspense fallback={null}>
          <LazySearchBlockVisualizer searchBlocks={searchBlocksMeta} />
        </Suspense>
      )}

      {capabilities.searchFormula && searchFormulaMeta && (
        <Suspense fallback={null}>
          <LazySearchFormulaPanel formula={searchFormulaMeta} />
        </Suspense>
      )}

      {capabilities.partitionInfo && partitionMeta && (
        <PartitionInfoPanel partition={partitionMeta} />
      )}

      {capabilities.treeHeap && treeHeapMeta && (
        <TreeHeapVisualizer
          treeHeap={treeHeapMeta}
          highlightedArrayIndex={highlightedTreeArrayIndex}
          onSelectArrayIndex={handleSelectArrayIndex}
        />
      )}

      {capabilities.buckets && bucketMeta && <BucketVisualizer bucketState={bucketMeta} />}

      {capabilities.sortingNetwork && networkMeta && (
        <SortingNetworkVisualizer sortingNetwork={networkMeta} />
      )}

      {capabilities.auxiliaryArrays && !capabilities.partitionInfo && (
        <AuxiliaryArraysPanel auxiliary={auxiliaryMeta} />
      )}
    </div>
  );

  const sourceElement = (
    <SourceCodePanel
      algorithmId={adapter.id}
      codeMap={adapter.code}
      activeLine={currentFrame?.metadata?.codeLines || currentFrame?.codeLine}
      isDemonstration={adapter.isDemonstration}
      isDescendingVariant={currentFrame?.metadata?.order === 'desc'}
    />
  );

  const inlineSourceElement = (
    <SourceCodePanel
      algorithmId={adapter.id}
      codeMap={adapter.code}
      activeLine={currentFrame?.metadata?.codeLines || currentFrame?.codeLine}
      isDemonstration={adapter.isDemonstration}
      isDescendingVariant={currentFrame?.metadata?.order === 'desc'}
      deferEditor
    />
  );

  const inputPanelElement = isSearching ? (
    <Suspense fallback={null}>
      <LazySearchingInputConfigPanel
        key={adapter.id}
        currentInput={state?.input || adapter.defaultInput}
        onApplyInput={handleApplyInput}
        disabled={state?.isPlaying}
        presets={adapter.presets}
        inputConstraints={inputConstraints}
      />
    </Suspense>
  ) : isTwoPointer ? (
    <Suspense fallback={null}>
      <LazyTwoPointerInputConfigPanel
        key={adapter.id}
        currentInput={state?.input || adapter.defaultInput}
        onApplyInput={handleApplyInput}
        disabled={state?.isPlaying}
        presets={adapter.presets}
        inputConstraints={inputConstraints}
      />
    </Suspense>
  ) : (
    <InputConfigPanel
      key={adapter.id}
      currentInput={state?.input || adapter.defaultInput}
      onApplyInput={handleApplyInput}
      disabled={state?.isPlaying}
      presets={adapter.presets}
      supportsOrder={capabilities.orderToggle}
      inputConstraints={inputConstraints}
    />
  );

  const controlsInspectorPanel = (
    <div className="space-y-4">
      {inputPanelElement}
      <ExecutionBackendControl
        algorithmId={adapter.id}
        input={state?.input ?? adapter.defaultInput}
      />
    </div>
  );

  const statsPanelElement = (
    <ExecutionStatsPanel
      stats={currentFrame?.stats}
      complexity={adapter.complexity}
      currentStep={state?.stepIndex || 0}
      totalSteps={state?.totalSteps || 1}
      capabilities={capabilities}
    />
  );

  const secondaryElement = (
    <div className="space-y-4">
      {(capabilities.recursionTree || capabilities.callStack) && recursionMeta && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {capabilities.recursionTree && (
            <RecursionTreeVisualizer
              tree={recursionMeta.tree}
              activeCallId={recursionMeta.activeCallId}
              activeBoundaries={recursionMeta.activeBoundaries}
            />
          )}
          {capabilities.callStack && (
            <CallStackPanel
              callStack={recursionMeta.callStack}
              activeCallId={recursionMeta.activeCallId}
              maxDepthReached={recursionMeta.maxDepthReached}
              maxActiveFrames={recursionMeta.maxActiveFrames}
              maxActiveQuickSortFrames={recursionMeta.maxActiveQuickSortFrames}
              maxActiveHeapifyFrames={recursionMeta.maxActiveHeapifyFrames}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,38%)_minmax(0,1fr)] gap-4 items-start">
        <div className="min-w-0">{statsPanelElement}</div>
        <div className="min-w-0">{inlineSourceElement}</div>
      </div>

      {capabilities.comparisonLab &&
        (adapter.id === 'quick-sort-lomuto' || adapter.id === 'quick-sort-hoare') && (
          <QuickSortComparisonPanel
            activeScheme={adapter.id === 'quick-sort-hoare' ? 'hoare' : 'lomuto'}
          />
        )}

      {adapter.educationalDetails && (
        <EducationalDetailsPanel
          educationalDetails={adapter.educationalDetails}
          complexity={adapter.complexity}
          name={adapter.name}
        />
      )}
    </div>
  );

  return (
    <WorkspaceShell
      algorithmId={adapter.id}
      categoryKey={workspaceCategoryKey}
      categoryLabel={workspaceCategoryLabel}
      explorerPath={explorerPath}
      labPath={labPath}
      title={adapter.name}
      description={adapter.description}
      badges={badges}
      timeComplexity={adapter.complexity?.time?.average || adapter.complexity?.time?.worst}
      spaceComplexity={adapter.complexity?.space?.auxiliary}
      predictionContext={{
        frames: state?.steps || state?.frames || null,
        stepIndex: state?.stepIndex || 0,
        onStepForward: nextStep,
      }}
      switcher={switcherElement}
      notice={noticeElement}
      narration={
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border shrink-0 ${getOpBadgeClass(
                currentFrame?.operationType
              )}`}
            >
              {currentFrame?.operationType || 'IDLE'}
            </span>
            <span className="truncate">
              {currentFrame?.explanation || 'Ready to begin execution.'}
            </span>
          </div>
          {currentFrame?.codeLine && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-[#8B949E] shrink-0">
              <Terminal className="w-3 h-3 text-cyan-400 light:text-cyan-700" />
              <span>Line {currentFrame.codeLine}</span>
            </span>
          )}
        </div>
      }
      canvasContent={canvasElement}
      playbackControls={
        <PlaybackControls
          isPlaying={!!state?.isPlaying}
          isCompleted={!!state?.isCompleted}
          status={state?.status}
          currentStep={state?.stepIndex || 0}
          totalSteps={state?.totalSteps || 1}
          speed={state?.speed || 1}
          onTogglePlay={togglePlay}
          onRestart={restart}
          onPrevStep={prevStep}
          onNextStep={nextStep}
          onGoToStep={goToStep}
          onSpeedChange={setSpeed}
        />
      }
      secondaryCanvasContent={secondaryElement}
      inspectorPanels={[
        { id: 'controls', label: 'Controls', content: controlsInspectorPanel },
        { id: 'stats', label: 'Telemetry', content: statsPanelElement },
      ]}
      sourceContent={sourceElement}
      memoryContent={
        <LazyMemoryExecutionTab
          algorithmId={adapter.id}
          frames={engine?.frames || []}
          stepIndex={state?.stepIndex || 0}
        />
      }
      learnContent={learnElement}
    />
  );
}
