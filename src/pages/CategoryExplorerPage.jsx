import { Suspense, lazy } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AlgorithmLibraryPage } from './AlgorithmLibraryPage.jsx';
import { ContextualRouteLoader } from '../components/loading/ContextualLoaders.jsx';

const SortingExplorerPage = lazy(() =>
  import('./SortingExplorerPage.jsx').then((m) => ({ default: m.SortingExplorerPage }))
);
const SearchingExplorerPage = lazy(() =>
  import('./SearchingExplorerPage.jsx').then((m) => ({ default: m.SearchingExplorerPage }))
);
const TwoPointerExplorerPage = lazy(() =>
  import('./TwoPointerExplorerPage.jsx').then((m) => ({ default: m.TwoPointerExplorerPage }))
);
const StringExplorerPage = lazy(() =>
  import('./StringExplorerPage.jsx').then((m) => ({ default: m.StringExplorerPage }))
);
const DataStructuresExplorerPage = lazy(() =>
  import('./DataStructuresExplorerPage.jsx').then((m) => ({ default: m.DataStructuresExplorerPage }))
);
const TreeHashExplorerPage = lazy(() =>
  import('./TreeHashExplorerPage.jsx').then((m) => ({ default: m.TreeHashExplorerPage }))
);
const GraphExplorerPage = lazy(() => import('./GraphExplorerPage.jsx'));
const AdvancedExplorerPage = lazy(() => import('./AdvancedExplorerPage.jsx'));

/**
 * Dedicated `/algorithms/:category` route wrapper delegating to the matching
 * lazy-loaded category explorer while preserving single-source category UI.
 */
export function CategoryExplorerPage() {
  const { category } = useParams();
  const slug = String(category || '').toLowerCase();

  const renderCategory = () => {
    switch (slug) {
      case 'sorting':
        return <SortingExplorerPage />;
      case 'searching':
        return <SearchingExplorerPage />;
      case 'two-pointers':
      case 'twopointers':
        return <TwoPointerExplorerPage />;
      case 'strings':
        return <StringExplorerPage />;
      case 'data-structures':
      case 'datastructures':
        return <DataStructuresExplorerPage />;
      case 'trees':
      case 'hashing':
        return <TreeHashExplorerPage />;
      case 'graphs':
        return <GraphExplorerPage />;
      case 'advanced':
        return <AdvancedExplorerPage />;
      case 'sliding-window':
      case 'slidingwindow':
        return <AlgorithmLibraryPage initialCategory="slidingWindow" />;
      default:
        return <AlgorithmLibraryPage />;
    }
  };

  return (
    <div className="space-y-2">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        <Link
          to="/algorithms"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8B949E] light:text-slate-600 hover:text-cyan-400 light:hover:text-cyan-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Categories</span>
        </Link>
      </div>
      <Suspense fallback={<ContextualRouteLoader variant={slug || 'content'} />}>
        {renderCategory()}
      </Suspense>
    </div>
  );
}
