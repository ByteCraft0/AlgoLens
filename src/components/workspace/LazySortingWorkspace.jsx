import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlgorithmWorkspace } from './AlgorithmWorkspace.jsx';
import { getAdapterById } from '../../algorithms/adapterLoader.js';
import {
  getCachedSortingAdapterById,
  loadSortingAdapterById,
} from '../../algorithms/sorting/lazySortingLoader.js';
import { PlannedSortingPage } from '../../pages/PlannedSortingPage.jsx';
import { Loader2, AlertCircle } from 'lucide-react';

/**
 * Resolves any of the 25 sorting algorithms by `:algorithmId`, serving eager core
 * adapters synchronously and lazily loading the remaining 18 sorting chunks on demand.
 */
export function LazySortingWorkspace({ algorithmId: explicitId = null }) {
  const params = useParams();
  const targetId = explicitId || params.algorithmId;

  const initialSync = getAdapterById(targetId) || getCachedSortingAdapterById(targetId);
  const [adapter, setAdapter] = useState(initialSync);
  const [loading, setLoading] = useState(!initialSync);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const immediate = getAdapterById(targetId) || getCachedSortingAdapterById(targetId);
    if (immediate) {
      setAdapter(immediate);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);
    loadSortingAdapterById(targetId)
      .then((loaded) => {
        if (cancelled) return;
        setAdapter(loaded);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Failed to load sorting algorithm module.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [targetId]);

  if (loading) {
    return (
      <div
        data-testid="sorting-workspace-loading"
        className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-3 text-[#8B949E]"
      >
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <span className="text-xs font-mono">Loading sorting visualizer module...</span>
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
          <Link to="/workspace/sorting/explorer" className="underline font-mono shrink-0">
            Back to Explorer
          </Link>
        </div>
      </div>
    );
  }

  if (!adapter) {
    return <PlannedSortingPage algorithmId={targetId} />;
  }

  return <AlgorithmWorkspace adapter={adapter} />;
}
