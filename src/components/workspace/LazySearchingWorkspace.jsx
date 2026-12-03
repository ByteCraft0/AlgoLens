import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlgorithmWorkspace } from './AlgorithmWorkspace.jsx';
import {
  getCachedSearchingAdapterById,
  loadSearchingAdapterById,
} from '../../algorithms/searching/lazySearchingLoader.js';
import { PlannedModulePage } from '../../pages/PlannedModulePage.jsx';
import { Loader2, AlertCircle } from 'lucide-react';

let searchingUiPreloadPromise = null;

function preloadSearchingUiModules() {
  if (!searchingUiPreloadPromise) {
    searchingUiPreloadPromise = Promise.all([
      import('./SearchingInputConfigPanel.jsx'),
      import('../../visualizers/SearchRangePanel.jsx'),
      import('../../visualizers/SearchResultPanel.jsx'),
      import('../../visualizers/SearchBlockVisualizer.jsx'),
      import('../../visualizers/SearchFormulaPanel.jsx'),
      import('../../visualizers/MatrixVisualizer.jsx'),
    ]);
  }
  return searchingUiPreloadPromise;
}

/**
 * Resolves any of the 20 searching algorithms lazily by `:algorithmId`
 * (defaulting to linear-search when mounted at `/workspace/searching`).
 */
export function LazySearchingWorkspace({ algorithmId: explicitId = null }) {
  const params = useParams();
  const targetId = explicitId || params.algorithmId || 'linear-search';

  const initialSync = getCachedSearchingAdapterById(targetId);
  const [adapter, setAdapter] = useState(initialSync);
  const [loading, setLoading] = useState(!initialSync);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const immediate = getCachedSearchingAdapterById(targetId);
    if (immediate) {
      setAdapter(immediate);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);
    Promise.all([loadSearchingAdapterById(targetId), preloadSearchingUiModules()])
      .then(([loaded]) => {
        if (cancelled) return;
        setAdapter(loaded);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Failed to load searching algorithm module.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [targetId]);

  if (loading) {
    return (
      <div
        data-testid="searching-workspace-loading"
        className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-3 text-[#8B949E]"
      >
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <span className="text-xs font-mono">Loading searching visualizer module...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Link to="/workspace/searching/explorer" className="underline font-mono shrink-0">
            Back to Explorer
          </Link>
        </div>
      </div>
    );
  }

  if (!adapter) {
    return (
      <PlannedModulePage
        category="Fundamentals"
        title={`Searching Module: ${targetId}`}
        description="This searching algorithm module was not found in the implemented Phase 02.1 catalogue."
        plannedAlgorithms={['Two Pointers', 'Sliding Window', 'KMP Pattern Matching']}
        targetPhase="Phase 02: Remaining Sequence Techniques"
      />
    );
  }

  return <AlgorithmWorkspace adapter={adapter} />;
}
