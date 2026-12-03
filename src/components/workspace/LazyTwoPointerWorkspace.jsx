import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlgorithmWorkspace } from './AlgorithmWorkspace.jsx';
import {
  getCachedTwoPointerAdapterById,
  loadTwoPointerAdapterById,
} from '../../algorithms/twoPointers/lazyTwoPointerLoader.js';
import { PlannedModulePage } from '../../pages/PlannedModulePage.jsx';
import { Loader2, AlertCircle } from 'lucide-react';

let twoPointerUiPreloadPromise = null;

function preloadTwoPointerUiModules() {
  if (!twoPointerUiPreloadPromise) {
    twoPointerUiPreloadPromise = Promise.all([
      import('./TwoPointerInputConfigPanel.jsx'),
      import('./TwoPointerWorkspaceAddon.jsx'),
    ]);
  }
  return twoPointerUiPreloadPromise;
}

/**
 * Resolves any of the 14 Two-Pointer algorithms lazily by `:algorithmId`
 * (defaulting to pair-with-target-sum when mounted at `/workspace/two-pointers`).
 */
export function LazyTwoPointerWorkspace({ algorithmId: explicitId = null }) {
  const params = useParams();
  const targetId = explicitId || params.algorithmId || 'pair-with-target-sum';

  const initialSync = getCachedTwoPointerAdapterById(targetId);
  const [adapter, setAdapter] = useState(initialSync);
  const [loading, setLoading] = useState(!initialSync);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const immediate = getCachedTwoPointerAdapterById(targetId);
    preloadTwoPointerUiModules();

    if (immediate) {
      setAdapter(immediate);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);
    Promise.all([loadTwoPointerAdapterById(targetId), preloadTwoPointerUiModules()])
      .then(([loaded]) => {
        if (cancelled) return;
        setAdapter(loaded);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Failed to load Two-Pointer algorithm module.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [targetId]);

  if (loading) {
    return (
      <div
        data-testid="two-pointer-workspace-loading"
        className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-3 text-[#8B949E]"
      >
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <span className="text-xs font-mono">Loading Two-Pointer visualizer module...</span>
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
          <Link to="/workspace/two-pointers/explorer" className="underline font-mono shrink-0">
            Back to Explorer
          </Link>
        </div>
      </div>
    );
  }

  if (!adapter) {
    return (
      <PlannedModulePage
        category="Two-Pointer Techniques"
        title={`Unknown Module: ${targetId}`}
        description="The requested Two-Pointer module ID was not found in the Phase 02.2 curriculum."
        plannedAlgorithms={[]}
        targetPhase="Phase 02.2 — Two-Pointer Techniques"
      />
    );
  }

  return <AlgorithmWorkspace key={adapter.id} adapter={adapter} />;
}
