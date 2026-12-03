import { Link, useNavigate } from 'react-router-dom';
import { getImplementedTwoPointerIndexEntries } from '../../algorithms/twoPointers/twoPointerIndex.js';
import { ContainerVisualizer } from '../../visualizers/ContainerVisualizer.jsx';
import { RainWaterVisualizer } from '../../visualizers/RainWaterVisualizer.jsx';
import { DualArrayVisualizer } from '../../visualizers/DualArrayVisualizer.jsx';
import { CompactionVisualizer } from '../../visualizers/CompactionVisualizer.jsx';
import { CombinationResultsPanel } from '../../visualizers/CombinationResultsPanel.jsx';
import { PartitionRegionVisualizer } from '../../visualizers/PartitionRegionVisualizer.jsx';
import { TwoPointerResultPanel } from '../../visualizers/TwoPointerResultPanel.jsx';

export function TwoPointerHeaderSwitcher({ adapterId }) {
  const navigate = useNavigate();
  const list = getImplementedTwoPointerIndexEntries();

  return (
    <div className="flex flex-wrap items-center gap-1 bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] p-1 rounded-lg border border-[#30363D]">
      <span className="text-[11px] text-[#8B949E] px-2 hidden sm:inline">Module:</span>
      <Link
        to="/workspace/two-pointers/pair-with-target-sum"
        className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
          adapterId === 'pair-with-target-sum'
            ? 'bg-indigo-600 text-white font-bold shadow-xs'
            : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
        }`}
      >
        Pair Sum
      </Link>
      <Link
        to="/workspace/two-pointers/container-with-most-water"
        className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
          adapterId === 'container-with-most-water'
            ? 'bg-indigo-600 text-white font-bold shadow-xs'
            : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
        }`}
      >
        Container
      </Link>
      <Link
        to="/workspace/two-pointers/trapping-rain-water"
        className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
          adapterId === 'trapping-rain-water'
            ? 'bg-indigo-600 text-white font-bold shadow-xs'
            : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
        }`}
      >
        Rain Water
      </Link>
      <Link
        to="/workspace/two-pointers/dutch-national-flag"
        className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
          adapterId === 'dutch-national-flag'
            ? 'bg-indigo-600 text-white font-bold shadow-xs'
            : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] light:hover:bg-[#EAEEF2]'
        }`}
      >
        DNF (3-Way)
      </Link>
      <select
        aria-label="Switch two-pointer algorithm"
        data-testid="two-pointer-algorithm-select"
        value={adapterId}
        onChange={(e) => navigate(`/workspace/two-pointers/${e.target.value}`)}
        className="px-2 py-1 rounded-md text-xs font-mono bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
      >
        {list.map((entry) => (
          <option key={entry.id} value={entry.slug}>
            {entry.name}
          </option>
        ))}
      </select>
      <Link
        to="/workspace/two-pointers/explorer"
        className="px-2.5 py-1 rounded-md text-xs font-mono bg-emerald-500/10 text-emerald-300 light:text-emerald-700 border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
      >
        Explorer ({list.length})
      </Link>
      <Link
        to="/workspace/two-pointers/compare"
        className="px-2.5 py-1 rounded-md text-xs font-mono bg-indigo-500/10 text-indigo-300 light:text-indigo-700 border border-indigo-500/25 hover:bg-indigo-500/20 transition-colors"
      >
        Technique Lab
      </Link>
    </div>
  );
}

export function TwoPointerVisualizerGroup({
  slot,
  capabilities,
  state,
  twoPointerMeta,
  twoPointerResultMeta,
}) {
  if (slot === 'above-array') {
    return (
      <>
        {capabilities.containerView && twoPointerMeta && (
          <ContainerVisualizer state={state} twoPointerMeta={twoPointerMeta} />
        )}
        {capabilities.rainWaterView && twoPointerMeta && (
          <RainWaterVisualizer state={state} twoPointerMeta={twoPointerMeta} />
        )}
        {capabilities.dualArrayView && twoPointerMeta && (
          <DualArrayVisualizer twoPointerMeta={twoPointerMeta} />
        )}
      </>
    );
  }

  return (
    <>
      {capabilities.compactionView && twoPointerMeta && (
        <CompactionVisualizer state={state} twoPointerMeta={twoPointerMeta} />
      )}
      {capabilities.combinationResultsView && twoPointerMeta && (
        <CombinationResultsPanel twoPointerMeta={twoPointerMeta} />
      )}
      {capabilities.partitionRegionView && twoPointerMeta && (
        <PartitionRegionVisualizer state={state} twoPointerMeta={twoPointerMeta} />
      )}
      {capabilities.twoPointerResult && twoPointerResultMeta && (
        <TwoPointerResultPanel twoPointerResult={twoPointerResultMeta} />
      )}
    </>
  );
}
