import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TWO_POINTER_CATALOGUE,
  TwoPointerImplementationStatus,
} from '../algorithms/twoPointers/twoPointerCatalogue.js';
import { TwoPointerCategoryTag } from '../engine/types.js';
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
  { id: 'all', label: 'All (14)' },
  { id: TwoPointerCategoryTag.OPPOSITE_DIRECTION, label: 'Opposite-Direction (5)' },
  { id: TwoPointerCategoryTag.SLOW_FAST, label: 'Slow / Fast & Read / Write (3)' },
  { id: TwoPointerCategoryTag.PARALLEL_POINTERS, label: 'Parallel Pointers (2)' },
  { id: TwoPointerCategoryTag.MULTI_POINTER, label: 'Multi-Pointer Sum (2)' },
  { id: TwoPointerCategoryTag.PARTITIONING, label: 'Partitioning (2)' },
];

export function TwoPointerExplorerPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const availableCount = TWO_POINTER_CATALOGUE.filter(
    (item) => item.status === TwoPointerImplementationStatus.AVAILABLE
  ).length;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TWO_POINTER_CATALOGUE.filter((entry) => {
      const tags = entry.categoryTags || [];
      const matchesFilter = activeFilter === 'all' ? true : tags.includes(activeFilter);
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.primaryCategory.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q) ||
        entry.group.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-[#30363D] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border border-emerald-500/25">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Phase 02.2 • {availableCount} / {TWO_POINTER_CATALOGUE.length} Two-Pointer Modules</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-[#161B22] light:bg-white text-[#8B949E] border border-[#30363D] light:border-[#D0D7DE]">
              Sliding Window &amp; String Matching Remain Planned
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Two-Pointer Curriculum Explorer
          </h1>
          <p className="text-sm text-[#8B949E] max-w-3xl">
            Browse all {TWO_POINTER_CATALOGUE.length} Two-Pointer algorithms across opposite-direction
            convergence, slow/fast compaction, parallel array scans, multi-pointer sum reductions,
            and in-place partitioning.
          </p>
        </div>

        <Link
          to="/workspace/two-pointers/compare"
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shrink-0 self-start"
        >
          <GitCompare className="w-4 h-4" />
          <span>Open Two-Pointer Technique Lab</span>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="tp-explorer-search"
              placeholder="Search two-pointer algorithms, invariants, groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] text-xs text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono text-[#8B949E]">
            <Filter className="w-3.5 h-3.5 text-indigo-400" />
            <span>Showing {filteredEntries.length} of {TWO_POINTER_CATALOGUE.length}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActiveFilter(opt.id)}
              className={`px-3 py-1 rounded-lg text-xs font-mono border transition-colors ${
                activeFilter === opt.id
                  ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                  : 'bg-[#161B22] dark:bg-[#161B22] light:bg-[#F6F8FA] text-[#8B949E] border-[#30363D] light:border-[#D0D7DE] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Catalogue Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEntries.map((entry) => (
          <div
            key={entry.id}
            data-testid={`tp-card-${entry.id}`}
            className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 flex flex-col justify-between space-y-4 hover:border-indigo-500/50 transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400">
                    {entry.group}
                  </span>
                  <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] mt-0.5">
                    {entry.name}
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 light:text-emerald-700 border border-emerald-500/30 shrink-0">
                  {entry.complexity.worst}
                </span>
              </div>

              <p className="text-xs text-[#8B949E] leading-relaxed">{entry.description}</p>

              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-cyan-300 light:text-cyan-700">
                  Space: {entry.complexity.space}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-purple-300 light:text-purple-700">
                  {entry.inputConstraints?.requiresSorted ? 'Sorted Required' : 'Unsorted Allowed'}
                </span>
              </div>

              <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1.5 pt-1">
                <Cpu className="w-3.5 h-3.5 text-[#8B949E] shrink-0" />
                <span className="truncate">{entry.canonicalCStatus}</span>
              </div>
              <div className="text-[11px] font-mono text-[#8B949E] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#8B949E] shrink-0" />
                <span className="truncate">{entry.expectedPanels.join(' • ')}</span>
              </div>
            </div>

            <Link
              to={`/workspace/two-pointers/${entry.slug}`}
              className="w-full inline-flex items-center justify-center space-x-2 px-3 py-2 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Open Interactive Visualizer</span>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
