import { useState, useEffect, lazy, Suspense } from 'react';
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
import { recordStoredActivity } from '../../services/storageService.js';
import { AlertCircle, Info, Sparkles, Terminal } from 'lucide-react';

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

export function AlgorithmWorkspace({ adapter }) {
  const navigate = useNavigate();
  const {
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

  // Active view tab for mobile / stacked mode
  const [activeTab, setActiveTab] = useState('visualizer'); // 'visualizer' | 'code' | 'stats'
  const [highlightedTreeArrayIndex, setHighlightedTreeArrayIndex] = useState(null);
  const [showPlannedMenu, setShowPlannedMenu] = useState(false);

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
  const categoryKey = String(adapter.category || '').toLowerCase();
  const isSearching = categoryKey === 'searching';
  const isTwoPointer = categoryKey === 'two-pointers';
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
  const availableSortingList = getAvailableSortingEntries();
  const plannedSortingList = getPlannedSortingEntries();
  const availableSearchingList = getAvailableSearchingEntries();

  // Operation badge color mapping
  const getOpBadgeClass = (opType) => {
    switch (opType) {
      case 'compare':
      case 'target-compare':
      case 'probe':
      case 'sum-eval':
      case 'area-eval':
      case 'duplicate-skip':
        return 'bg-amber-400/15 text-amber-400 border-amber-400/30';
      case 'swap':
      case 'shift':
      case 'reverse':
      case 'partition-step':
      case 'zero-fill':
        return 'bg-pink-400/15 text-pink-400 border-pink-400/30';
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
        return 'bg-indigo-400/15 text-indigo-400 border-indigo-400/30';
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
        return 'bg-cyan-400/15 text-cyan-400 border-cyan-400/30';
      case 'pivot':
      case 'candidate-update':
      case 'match-record':
        return 'bg-purple-400/15 text-purple-300 border-purple-400/30';
      case 'free':
      case 'not-found':
        return 'bg-rose-400/15 text-rose-400 border-rose-400/30';
      case 'return':
      case 'finalize':
      case 'complete':
      case 'found':
      case 'boundary-found':
        return 'bg-emerald-400/15 text-emerald-400 border-emerald-400/30';
      default:
        return 'bg-[#30363D] light:bg-[#EAEEF2] text-[#E6EDF3] light:text-[#1F2328] border-[#30363D] light:border-[#D0D7DE]';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Workspace Header */}
      <div className="border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {adapter.category} • {adapter.subCategory || adapter.dataStructureType}
            </span>
            {adapter.isDemonstration && (
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/30 flex items-center space-x-1">
                <Sparkles className="w-3 h-3" />
                <span>Phase 00 Demonstration</span>
              </span>
            )}
          </div>

          {isSearching && (
            <div className="flex flex-wrap items-center gap-1 bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] p-1 rounded-lg border border-[#30363D]">
              <span className="text-[11px] text-[#8B949E] px-2 hidden sm:inline">Module:</span>
              <Link
                to="/workspace/searching/linear-search"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'linear-search'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Linear
              </Link>
              <Link
                to="/workspace/searching/binary-search-iterative"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'binary-search-iterative'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Binary (Iter)
              </Link>
              <Link
                to="/workspace/searching/binary-search-recursive"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'binary-search-recursive'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Binary (Rec)
              </Link>
              <Link
                to="/workspace/searching/sorted-matrix-search"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'sorted-matrix-search'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                2D Matrix
              </Link>
              <select
                aria-label="Switch searching algorithm"
                data-testid="searching-algorithm-select"
                value={adapter.id}
                onChange={(e) => navigate(`/workspace/searching/${e.target.value}`)}
                className="px-2 py-1 rounded-md text-xs font-mono bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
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
                className="px-2.5 py-1 rounded-md text-xs font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 hover:bg-indigo-500/20 transition-colors"
              >
                Compare Lab
              </Link>
            </div>
          )}

          {isTwoPointer && (
            <Suspense fallback={null}>
              <LazyTwoPointerHeaderSwitcher adapterId={adapter.id} />
            </Suspense>
          )}

          {adapter.category === 'Sorting' && (
            <div className="flex flex-wrap items-center gap-1 bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] p-1 rounded-lg border border-[#30363D]">
              <span className="text-[11px] text-[#8B949E] px-2 hidden sm:inline">Module:</span>
              <Link
                to="/workspace/sorting/bubble-sort"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'bubble-sort'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Bubble Sort
              </Link>
              <Link
                to="/workspace/sorting/selection-sort"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'selection-sort'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Selection Sort
              </Link>
              <Link
                to="/workspace/sorting/insertion-sort"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'insertion-sort'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Insertion Sort
              </Link>
              <Link
                to="/workspace/sorting/merge-sort"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'merge-sort'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Merge Sort
              </Link>
              <Link
                to="/workspace/sorting/quick-sort-lomuto"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'quick-sort-lomuto'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Quick Sort (Lomuto)
              </Link>
              <Link
                to="/workspace/sorting/quick-sort-hoare"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'quick-sort-hoare'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Quick Sort (Hoare)
              </Link>
              <Link
                to="/workspace/sorting/heap-sort"
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  adapter.id === 'heap-sort'
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
                }`}
              >
                Heap Sort
              </Link>
              <select
                aria-label="Switch sorting algorithm"
                data-testid="sorting-algorithm-select"
                value={adapter.id}
                onChange={(e) => navigate(`/workspace/sorting/${e.target.value}`)}
                className="px-2 py-1 rounded-md text-xs font-mono bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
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
                className="px-2.5 py-1 rounded-md text-xs font-mono bg-indigo-500/10 text-indigo-300 light:text-indigo-700 border border-indigo-500/25 hover:bg-indigo-500/20 transition-colors"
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
                      : 'text-[#8B949E] border-transparent hover:text-amber-300 light:hover:text-amber-700 hover:bg-[#1C2128] light:hover:bg-[#EAEEF2]'
                  }`}
                >
                  Planned ({plannedSortingList.length})
                </button>
              )}
            </div>
          )}
        </div>

        {String(adapter.category || '').toLowerCase() === 'sorting' &&
          showPlannedMenu &&
          plannedSortingList.length > 0 && (
          <div
            data-testid="planned-sorting-catalogue-strip"
            className="mb-3 p-3 rounded-xl bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] space-y-2"
          >
            <div className="text-[11px] font-mono text-[#8B949E]">
              Planned Sorting Curriculum ({plannedSortingList.length} upcoming algorithms — read-only metadata previews):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {plannedSortingList.map((item) => (
                <Link
                  key={item.id}
                  to={`/workspace/sorting/${item.slug}`}
                  className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-amber-300 light:hover:text-amber-700 hover:border-amber-500/40 transition-colors"
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          {adapter.name}
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-[#8B949E] leading-relaxed max-w-4xl">
          {adapter.description}
        </p>

        {adapter.isDemonstration && (
          <div className="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-start space-x-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Demonstration Notice:</strong> This workspace demonstrates the deterministic
              execution engine contract, state transitions, comparison highlighting, and swap frames.
              Full production algorithms (e.g. Bubble Sort, Quick Sort) are not implemented during
              Phase 00 and will be integrated by students in subsequent phases.
            </div>
          </div>
        )}
      </div>

      {loadError && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center space-x-2">
          <AlertCircle className="w-5 h-5" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Input Configuration Panel */}
      {isSearching ? (
        <Suspense fallback={null}>
          <LazySearchingInputConfigPanel
            key={adapter.id}
            currentInput={state?.input || adapter.defaultInput}
            onApplyInput={(newInput) => setInput(newInput)}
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
            onApplyInput={(newInput) => setInput(newInput)}
            disabled={state?.isPlaying}
            presets={adapter.presets}
            inputConstraints={inputConstraints}
          />
        </Suspense>
      ) : (
        <InputConfigPanel
          key={adapter.id}
          currentInput={state?.input || adapter.defaultInput}
          onApplyInput={(newInput) => setInput(newInput)}
          disabled={state?.isPlaying}
          presets={adapter.presets}
          supportsOrder={capabilities.orderToggle}
          inputConstraints={inputConstraints}
        />
      )}

      {/* Current Step Explanation Banner */}
      <div className="p-3.5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-3">
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase border ${getOpBadgeClass(
              currentFrame?.operationType
            )}`}
          >
            {currentFrame?.operationType || 'IDLE'}
          </span>
          <span className="text-xs sm:text-sm text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] font-medium">
            {currentFrame?.explanation || 'Ready to begin execution.'}
          </span>
        </div>

        {currentFrame?.codeLine && (
          <div className="flex items-center space-x-1.5 text-xs text-[#8B949E] font-mono self-start sm:self-auto">
            <Terminal className="w-3.5 h-3.5 text-indigo-400" />
            <span>Line {currentFrame.codeLine}</span>
          </div>
        )}
      </div>

      <ExecutionBackendControl algorithmId={adapter.id} input={state?.input ?? adapter.defaultInput} />

      {/* Playback Controls Component */}
      <PlaybackControls
        isPlaying={!!state?.isPlaying}
        isCompleted={!!state?.isCompleted}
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

      {/* Mobile Tab Navigation */}
      <div className="flex lg:hidden border-b border-[#30363D] space-x-2">
        <button
          type="button"
          onClick={() => setActiveTab('visualizer')}
          className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'visualizer'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-[#8B949E]'
          }`}
        >
          Canvas Visualizer
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('code')}
          className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'code'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-[#8B949E]'
          }`}
        >
          Source Code
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'stats'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-[#8B949E]'
          }`}
        >
          Statistics & Complexity
        </button>
        {(capabilities.recursionTree || capabilities.callStack) && recursionMeta && (
          <button
            type="button"
            onClick={() => setActiveTab('recursion')}
            className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'recursion'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-[#8B949E]'
            }`}
          >
            {capabilities.recursionTree ? 'Recursion & Stack' : 'Call Stack'}
          </button>
        )}
      </div>

      {/* Main Workspace Layout (Desktop 2-Column Grid / Mobile Tabs) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visualizer Canvas (or Tab) */}
        <div
          className={`lg:col-span-7 space-y-6 ${
            activeTab === 'visualizer' ? 'block' : 'hidden lg:block'
          }`}
        >
          {capabilities.matrixView && (
            <Suspense fallback={null}>
              <LazyMatrixVisualizer
                state={currentFrame?.state || []}
                matrixMeta={matrixMeta}
              />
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
              onSelectIndex={(idx) =>
                setHighlightedTreeArrayIndex((prev) => (prev === idx ? null : idx))
              }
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
              onSelectArrayIndex={(idx) =>
                setHighlightedTreeArrayIndex((prev) => (prev === idx ? null : idx))
              }
            />
          )}

          {capabilities.buckets && bucketMeta && (
            <BucketVisualizer bucketState={bucketMeta} />
          )}

          {capabilities.sortingNetwork && networkMeta && (
            <SortingNetworkVisualizer sortingNetwork={networkMeta} />
          )}

          {capabilities.auxiliaryArrays && !capabilities.partitionInfo && (
            <AuxiliaryArraysPanel auxiliary={auxiliaryMeta} />
          )}

          {capabilities.recursionTree && recursionMeta && (
            <div className="hidden lg:block">
              <RecursionTreeVisualizer
                tree={recursionMeta.tree}
                activeCallId={recursionMeta.activeCallId}
                activeBoundaries={recursionMeta.activeBoundaries}
              />
            </div>
          )}

          {/* Desktop stats placement under visualizer */}
          <div className="hidden lg:block">
            <ExecutionStatsPanel
              stats={currentFrame?.stats}
              complexity={adapter.complexity}
              currentStep={state?.stepIndex || 0}
              totalSteps={state?.totalSteps || 1}
              capabilities={capabilities}
            />
          </div>
        </div>

        {/* Right Column: Source Code Panel & Call Stack (or Tab) */}
        <div
          className={`lg:col-span-5 space-y-6 ${
            activeTab === 'code' ? 'block' : 'hidden lg:block'
          }`}
        >
          <SourceCodePanel
            algorithmId={adapter.id}
            codeMap={adapter.code}
            activeLine={currentFrame?.metadata?.codeLines || currentFrame?.codeLine}
            isDemonstration={adapter.isDemonstration}
            isDescendingVariant={currentFrame?.metadata?.order === 'desc'}
          />

          {capabilities.callStack && recursionMeta && (
            <div className="hidden lg:block">
              <CallStackPanel
                callStack={recursionMeta.callStack}
                activeCallId={recursionMeta.activeCallId}
                maxDepthReached={recursionMeta.maxDepthReached}
                maxActiveFrames={recursionMeta.maxActiveFrames}
                maxActiveQuickSortFrames={recursionMeta.maxActiveQuickSortFrames}
                maxActiveHeapifyFrames={recursionMeta.maxActiveHeapifyFrames}
              />
            </div>
          )}
        </div>

        {/* Mobile Tab for Recursion Tree & Call Stack */}
        {capabilities.callStack && recursionMeta && (
          <div
            className={`lg:hidden col-span-1 space-y-6 ${
              activeTab === 'recursion' ? 'block' : 'hidden'
            }`}
          >
            <CallStackPanel
              callStack={recursionMeta.callStack}
              activeCallId={recursionMeta.activeCallId}
              maxDepthReached={recursionMeta.maxDepthReached}
              maxActiveFrames={recursionMeta.maxActiveFrames}
              maxActiveQuickSortFrames={recursionMeta.maxActiveQuickSortFrames}
              maxActiveHeapifyFrames={recursionMeta.maxActiveHeapifyFrames}
            />
            {capabilities.recursionTree && (
              <RecursionTreeVisualizer
                tree={recursionMeta.tree}
                activeCallId={recursionMeta.activeCallId}
                activeBoundaries={recursionMeta.activeBoundaries}
              />
            )}
          </div>
        )}

        {/* Mobile Tab for Stats */}
        <div
          className={`lg:hidden col-span-1 space-y-6 ${
            activeTab === 'stats' ? 'block' : 'hidden'
          }`}
        >
          <ExecutionStatsPanel
            stats={currentFrame?.stats}
            complexity={adapter.complexity}
            currentStep={state?.stepIndex || 0}
            totalSteps={state?.totalSteps || 1}
            capabilities={capabilities}
          />
        </div>
      </div>

      {/* Lomuto vs Hoare Educational Comparison Panel */}
      {capabilities.comparisonLab &&
        (adapter.id === 'quick-sort-lomuto' || adapter.id === 'quick-sort-hoare') && (
          <QuickSortComparisonPanel
            activeScheme={adapter.id === 'quick-sort-hoare' ? 'hoare' : 'lomuto'}
          />
        )}

      {/* Educational Concept Analysis & Walkthrough Panel */}
      {adapter.educationalDetails && (
        <EducationalDetailsPanel
          educationalDetails={adapter.educationalDetails}
          complexity={adapter.complexity}
          name={adapter.name}
        />
      )}
    </div>
  );
}
