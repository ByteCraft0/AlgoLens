import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getSearchingCatalogue,
  SearchingImplementationStatus,
} from '../algorithms/searching/searchingCatalogue.js';
import { SearchingCategoryTag } from '../engine/types.js';
import {
  Search,
  Play,
  GitCompare,
  Layers,
  CheckCircle2,
  Cpu,
  Filter,
} from 'lucide-react';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All (20)' },
  { id: SearchingCategoryTag.UNSORTED, label: 'Unsorted Allowed' },
  { id: SearchingCategoryTag.SORTED_REQUIRED, label: 'Sorted Required' },
  { id: SearchingCategoryTag.ITERATIVE, label: 'Iterative' },
  { id: SearchingCategoryTag.RECURSIVE, label: 'Recursive' },
  { id: SearchingCategoryTag.EXACT_MATCH, label: 'Exact Match' },
  { id: SearchingCategoryTag.BOUNDARY_SEARCH, label: 'Boundary Search' },
  { id: SearchingCategoryTag.RANGE_DISTRIBUTION, label: 'Range & Distribution' },
  { id: SearchingCategoryTag.SPECIALIZED_BINARY, label: 'Specialized Binary' },
  { id: SearchingCategoryTag.MODIFIED_ARRAY, label: 'Modified Array' },
  { id: SearchingCategoryTag.MATRIX_2D, label: '2D Matrix' },
  { id: SearchingCategoryTag.VARIANT, label: 'Variants' },
];

export function SearchingExplorerPage() {
  const catalogue = getSearchingCatalogue();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const availableCount = catalogue.filter(
    (item) => item.status === SearchingImplementationStatus.AVAILABLE
  ).length;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogue.filter((entry) => {
      const tags = entry.categoryTags || [];
      const matchesFilter = activeFilter === 'all' ? true : tags.includes(activeFilter);
      if (!matchesFilter) return false;
      if (!q) return true;

      return (
        entry.name.toLowerCase().includes(q) ||
        entry.primaryCategory.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q) ||
        entry.batch.toLowerCase().includes(q)
      );
    });
  }, [catalogue, searchQuery, activeFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-[#30363D] light:border-[#D0D7DE] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border border-emerald-500/25">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Phase 02.1 • {availableCount} / {catalogue.length} Searching Modules</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-[#161B22] light:bg-white text-[#8B949E] border border-[#30363D] light:border-[#D0D7DE]">
              Sliding Window &amp; String Matching Remain Planned
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Searching Algorithm Explorer
          </h1>
          <p className="text-sm text-[#8B949E] max-w-3xl">
            Browse, filter, and launch all {catalogue.length} searching algorithms and variants across
            sequential, interval, range/distribution, specialized binary, boundary, modified-array,
            and 2D matrix paradigms.
          </p>
        </div>

        <Link
          to="/workspace/searching/compare"
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shrink-0 self-start"
        >
          <GitCompare className="w-4 h-4" />
          <span>Open Searching Comparison Lab</span>
        </Link>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search searching algorithms, variants, or constraints..."
              aria-label="Search searching algorithms"
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] placeholder-[#8B949E] focus:border-indigo-500 focus:outline-hidden"
            />
          </div>
          <div className="flex items-center space-x-2 text-xs font-mono text-[#8B949E]">
            <Filter className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              Showing <strong className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">{filteredEntries.length}</strong> of{' '}
              {catalogue.length} modules
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setActiveFilter(option.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors border ${
                activeFilter === option.id
                  ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                  : 'bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] border-[#30363D] hover:text-[#E6EDF3] hover:border-indigo-500/40'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Algorithm Cards */}
      {filteredEntries.length === 0 ? (
        <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-8 text-center text-sm text-[#8B949E]">
          No searching algorithms matched your search and filter selection.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEntries.map((entry) => {
            const isMatrix = Boolean(entry.inputConstraints?.requiresMatrix);
            const isBoundary = entry.categoryTags.includes(SearchingCategoryTag.BOUNDARY_SEARCH);
            const isRecursive = entry.categoryTags.includes(SearchingCategoryTag.RECURSIVE);
            const requiresSorted = Boolean(entry.complexity?.requiresSorted);

            return (
              <div
                key={entry.id}
                data-testid={`searching-explorer-card-${entry.id}`}
                className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/50 rounded-xl p-4 flex flex-col justify-between space-y-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono text-indigo-400">
                        {entry.primaryCategory}
                      </span>
                      <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                        {entry.name}
                      </h2>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                      Available
                    </span>
                  </div>

                  {entry.isVariant && entry.variantOf && (
                    <div className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/25 inline-block">
                      Variant of {entry.variantOf}
                    </div>
                  )}

                  <p className="text-xs text-[#8B949E] leading-relaxed">{entry.description}</p>

                  {/* Complexity Metrics Strip */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] rounded-lg p-2">
                    <div>
                      <span className="text-[#8B949E]">Best: </span>
                      <span className="text-emerald-400">{entry.complexity?.best}</span>
                    </div>
                    <div>
                      <span className="text-[#8B949E]">Avg: </span>
                      <span className="text-amber-300">{entry.complexity?.average}</span>
                    </div>
                    <div>
                      <span className="text-[#8B949E]">Worst: </span>
                      <span className="text-rose-400">{entry.complexity?.worst}</span>
                    </div>
                    <div>
                      <span className="text-[#8B949E]">Space: </span>
                      <span className="text-cyan-300">{entry.complexity?.space}</span>
                    </div>
                  </div>

                  {/* Classification Pills */}
                  <div className="flex flex-wrap gap-1">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                        requiresSorted
                          ? 'bg-indigo-500/10 text-indigo-300 light:text-indigo-700 border-indigo-500/25'
                          : 'bg-emerald-500/10 text-emerald-300 light:text-emerald-700 border-emerald-500/25'
                      }`}
                    >
                      {requiresSorted ? 'Sorted Required' : 'Unsorted / Modified'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] border border-[#30363D] light:border-[#D0D7DE]">
                      {isRecursive ? 'Recursive' : 'Iterative'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] border border-[#30363D] light:border-[#D0D7DE]">
                      {isMatrix ? '2D Matrix' : isBoundary ? 'Boundary Search' : 'Exact Match'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#0D1117] light:bg-[#F6F8FA] text-indigo-300 light:text-indigo-700 border border-[#30363D] light:border-[#D0D7DE] inline-flex items-center space-x-1">
                      <Cpu className="w-2.5 h-2.5" />
                      <span>Phase 02.1 C99</span>
                    </span>
                  </div>

                  {entry.inputConstraints?.restrictionNote && (
                    <div className="text-[10px] text-[#8B949E]">
                      {entry.inputConstraints.restrictionNote}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#30363D]/70 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[#8B949E] truncate flex items-center space-x-1">
                    <Layers className="w-3 h-3 shrink-0" />
                    <span>{entry.expectedPanels?.length || 3} Panels</span>
                  </span>
                  <Link
                    to={`/workspace/searching/${entry.slug}`}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shrink-0"
                  >
                    <Play className="w-3 h-3" />
                    <span>Visualize</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
