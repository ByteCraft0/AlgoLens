import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  GitCompare,
  Search,
  Sparkles,
  Layers,
  LayoutGrid,
  List,
  RotateCcw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { getAllCurriculumEntries, getCurriculumSummary } from '../data/curriculumMeta.js';
import { getStoredProgress } from '../services/storageService.js';
import { getCategoryTheme } from '../styles/categoryTheme.js';
import { CategoryIllustration } from '../components/ui/CategoryIllustrations.jsx';
import { BentoCard, AccentBadge } from '../components/ui/SurfacePrimitives.jsx';
import { BookmarkButton } from '../components/ui/BookmarkButton.jsx';

export function AlgorithmLibraryPage({ initialCategory = 'all' }) {
  const [browseMode, setBrowseMode] = useState(
    initialCategory !== 'all' ? 'algorithms' : 'categories'
  ); // 'categories' | 'algorithms'
  const [viewLayout, setViewLayout] = useState('grid'); // 'grid' | 'list'
  const [query, setQuery] = useState('');
  const [selectedFamily, setSelectedFamily] = useState(initialCategory);
  const [selectedTechnique, setSelectedTechnique] = useState('all');
  const [hoveredFamily, setHoveredFamily] = useState(null);
  const [visibleLimit, setVisibleLimit] = useState(48);
  const loadMoreSentinelRef = useRef(null);

  useEffect(() => {
    const family = initialCategory || 'all';
    setSelectedFamily(family);
    setSelectedTechnique('all');
    setBrowseMode(family === 'all' ? 'categories' : 'algorithms');
  }, [initialCategory]);

  const summary = useMemo(() => getCurriculumSummary(), []);
  const allEntries = useMemo(() => getAllCurriculumEntries(), []);
  const [progress, setProgress] = useState(getStoredProgress);

  useEffect(() => {
    const refresh = (event) => {
      if (['progress', 'scope'].includes(event?.detail?.area)) {
        setProgress(getStoredProgress());
      }
    };
    window.addEventListener('algolens:storage-updated', refresh);
    setProgress(getStoredProgress());
    return () => window.removeEventListener('algolens:storage-updated', refresh);
  }, []);

  // Automatically switch to individual algorithm results when user types a specific query
  const effectiveBrowseMode = query.trim().length > 0 ? 'algorithms' : browseMode;

  const availableTechniques = useMemo(() => {
    const pool =
      selectedFamily === 'all'
        ? allEntries
        : allEntries.filter((e) => e.familyKey === selectedFamily);
    return [...new Set(pool.map((e) => e.subCategory).filter(Boolean))].sort();
  }, [allEntries, selectedFamily]);

  const filteredFamilies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summary.families.filter((fam) => {
      if (selectedFamily !== 'all' && fam.key !== selectedFamily) return false;
      if (!q) return true;
      return (
        fam.title.toLowerCase().includes(q) ||
        fam.shortDesc.toLowerCase().includes(q) ||
        fam.quickLinks.some((link) => link.label.toLowerCase().includes(q))
      );
    });
  }, [summary.families, query, selectedFamily]);

  const filteredAlgorithms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (selectedFamily !== 'all' && entry.familyKey !== selectedFamily) return false;
      if (selectedTechnique !== 'all' && entry.subCategory !== selectedTechnique) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.familyLabel.toLowerCase().includes(q) ||
        (entry.subCategory || '').toLowerCase().includes(q) ||
        (entry.description || '').toLowerCase().includes(q) ||
        entry.tags.some((t) => String(t).toLowerCase().includes(q))
      );
    });
  }, [allEntries, query, selectedFamily, selectedTechnique]);

  const resetFilters = () => {
    setQuery('');
    setSelectedFamily('all');
    setSelectedTechnique('all');
    setVisibleLimit(48);
  };

  useEffect(() => {
    setVisibleLimit(48);
  }, [query, selectedFamily, selectedTechnique, effectiveBrowseMode]);

  const visibleAlgorithms = useMemo(
    () => filteredAlgorithms.slice(0, visibleLimit),
    [filteredAlgorithms, visibleLimit]
  );

  useEffect(() => {
    if (
      effectiveBrowseMode !== 'algorithms' ||
      visibleLimit >= filteredAlgorithms.length ||
      typeof IntersectionObserver !== 'function'
    ) {
      return undefined;
    }
    const target = loadMoreSentinelRef.current;
    if (!target) return undefined;
    let active = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (active && entries.some((e) => e.isIntersecting)) {
          setVisibleLimit((prev) => Math.min(filteredAlgorithms.length, prev + 48));
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(target);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [effectiveBrowseMode, visibleLimit, filteredAlgorithms, viewLayout]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Compact Library Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
            <Layers className="w-4 h-4" />
            <span className="tabular-nums">
              {allEntries.length} Curriculum Entries • 5 Languages • 10 Learning Hubs
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Algorithm Library
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 max-w-2xl">
            Explore by learning hub or filter across all {allEntries.length} individual algorithms, data structures, and workspaces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Browse Mode Switcher */}
          <div
            role="group"
            aria-label="Library browsing mode"
            className="flex items-center p-1 rounded-lg bg-[#141920] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-xs"
          >
            <button
              type="button"
              onClick={() => setBrowseMode('categories')}
              aria-pressed={effectiveBrowseMode === 'categories'}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                effectiveBrowseMode === 'categories'
                  ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 border border-[#30363D] light:border-slate-200 shadow-xs'
                  : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900'
              }`}
            >
              Categories ({summary.families.length})
            </button>
            <button
              type="button"
              onClick={() => setBrowseMode('algorithms')}
              aria-pressed={effectiveBrowseMode === 'algorithms'}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                effectiveBrowseMode === 'algorithms'
                  ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 border border-[#30363D] light:border-slate-200 shadow-xs'
                  : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900'
              }`}
            >
              All Algorithms ({allEntries.length})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#8B949E] light:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 184 algorithms..."
              aria-label="Filter algorithm library"
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedFamily('all');
              setSelectedTechnique('all');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              selectedFamily === 'all'
                ? 'bg-[#E6EDF3] text-[#0D1117] border-[#E6EDF3] light:bg-slate-900 light:text-white light:border-slate-900'
                : 'bg-[#141920] light:bg-white text-[#8B949E] light:text-slate-600 border-[#2B313A] light:border-slate-200 hover:text-[#E6EDF3] light:hover:text-slate-900'
            }`}
          >
            All Hubs ({allEntries.length})
          </button>
          {summary.families.map((fam) => (
            <button
              key={fam.key}
              type="button"
              onClick={() => {
                setSelectedFamily(fam.key);
                setSelectedTechnique('all');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                selectedFamily === fam.key
                  ? fam.theme.badge
                  : 'bg-[#141920] light:bg-white text-[#8B949E] light:text-slate-600 border-[#2B313A] light:border-slate-200 hover:text-[#E6EDF3] light:hover:text-slate-900'
              }`}
            >
              {fam.title} ({fam.count})
            </button>
          ))}
        </div>

        {/* Technique filter, layout toggle & result count when browsing individual algorithms */}
        {effectiveBrowseMode === 'algorithms' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by technique"
                value={selectedTechnique}
                onChange={(e) => setSelectedTechnique(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
              >
                <option value="all">All Techniques ({availableTechniques.length})</option>
                {availableTechniques.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <span className="text-xs font-mono tabular-nums text-[#8B949E] light:text-slate-600" aria-live="polite">
                Showing {filteredAlgorithms.length} of {allEntries.length} algorithms
              </span>

              {(query || selectedFamily !== 'all' || selectedTechnique !== 'all') && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs text-cyan-400 light:text-cyan-700 hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 bg-[#141920] light:bg-slate-100 p-0.5 rounded-lg border border-[#2B313A] light:border-slate-200">
              <button
                type="button"
                onClick={() => setViewLayout('grid')}
                aria-label="Grid view"
                aria-pressed={viewLayout === 'grid'}
                className={`p-1.5 rounded ${
                  viewLayout === 'grid'
                    ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700'
                    : 'text-[#8B949E] light:text-slate-600'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('list')}
                aria-label="Compact list view"
                aria-pressed={viewLayout === 'list'}
                className={`p-1.5 rounded ${
                  viewLayout === 'list'
                    ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700'
                    : 'text-[#8B949E] light:text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mode 1: Category Browsing */}
      {effectiveBrowseMode === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFamilies.map((fam) => {
            const Icon = fam.icon;
            return (
              <div
                key={fam.key}
                onMouseEnter={() => setHoveredFamily(fam.key)}
                onMouseLeave={() => setHoveredFamily((prev) => (prev === fam.key ? null : prev))}
                onFocus={() => setHoveredFamily(fam.key)}
                onBlur={() => setHoveredFamily((prev) => (prev === fam.key ? null : prev))}
                className={`rounded-xl ${fam.theme.tintBg} border ${fam.theme.borderBase} ${fam.theme.borderHover} p-5 shadow-sm algolens-card-interactive flex flex-col justify-between gap-4`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border ${fam.theme.iconBg}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <AccentBadge className={fam.theme.badge}>
                        {fam.count} Entries
                      </AccentBadge>
                    </div>
                    <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
                      {fam.title}
                    </h2>
                    <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
                      {fam.shortDesc}
                    </p>
                  </div>

                  <div className="shrink-0 rounded-lg bg-[#0D1117]/60 light:bg-white/80 border border-[#2B313A]/70 light:border-slate-200 p-2">
                    <CategoryIllustration
                      category={fam.key}
                      className="w-20 h-14"
                      activePreview={hoveredFamily === fam.key}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#2B313A]/60 light:border-slate-200/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {fam.quickLinks.map((ql) => (
                      <Link
                        key={ql.to}
                        to={ql.to}
                        className="px-2 py-1 rounded text-[11px] font-medium bg-[#10151B] light:bg-slate-100 text-[#E6EDF3] light:text-slate-700 border border-[#2B313A] light:border-slate-200 hover:border-slate-400 transition-colors"
                      >
                        {ql.label}
                      </Link>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={fam.labPath}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900 bg-[#10151B] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 transition-colors"
                    >
                      <GitCompare className="w-3 h-3" />
                      <span>Lab</span>
                    </Link>
                    <Link
                      to={fam.explorerPath}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${fam.theme.badge} hover:opacity-90 transition-opacity`}
                    >
                      <span>Explorer</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mode 2: Individual Algorithm Browsing (184 entries) */}
      {effectiveBrowseMode === 'algorithms' && (
        filteredAlgorithms.length === 0 ? (
          <BentoCard className="p-8 text-center space-y-2">
            <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
              No matching algorithms found
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600">
              Adjust your search terms or reset hub and technique filters to view all {allEntries.length} curriculum entries.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 text-[#0D1117] text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Filters</span>
            </button>
          </BentoCard>
        ) : viewLayout === 'list' ? (
          <div className="space-y-3">
          <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white overflow-hidden divide-y divide-[#2B313A]/60 light:divide-slate-200">
            {visibleAlgorithms.map((entry) => {
              const theme = getCategoryTheme(entry.familyKey);
              const status = progress.topics?.[entry.id]?.status;
              return (
                <Link
                  key={entry.id}
                  to={entry.path}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#1C2128] light:hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 flex-1 flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono border shrink-0 ${theme.badge}`}>
                      {entry.familyLabel}
                    </span>
                    <span className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                      {entry.name}
                    </span>
                    <span className="hidden md:inline text-[11px] text-[#8B949E] light:text-slate-500 truncate">
                      {entry.subCategory}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-[11px] font-mono tabular-nums">
                    {entry.timeComplexity && (
                      <span className="text-emerald-400 light:text-emerald-700">
                        {entry.timeComplexity}
                      </span>
                    )}
                    {status === 'completed' && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 light:text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </span>
                    )}
                    <ArrowRight className="w-3.5 h-3.5 text-[#8B949E]" />
                  </div>
                </Link>
              );
            })}
          </div>
          {visibleLimit < filteredAlgorithms.length && (
            <div ref={loadMoreSentinelRef} className="flex items-center justify-center pt-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => Math.min(filteredAlgorithms.length, prev + 48))}
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50"
              >
                Show More ({filteredAlgorithms.length - visibleLimit} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredAlgorithms.length)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono text-[#8B949E] light:text-slate-600 hover:text-cyan-400"
              >
                Show All ({filteredAlgorithms.length})
              </button>
            </div>
          )}
          </div>
        ) : (
          <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleAlgorithms.map((entry) => {
              const theme = getCategoryTheme(entry.familyKey);
              const status = progress.topics?.[entry.id]?.status;
              return (
                <Link
                  key={entry.id}
                  to={entry.path}
                  className={`group rounded-xl ${theme.tintBg} border ${theme.borderBase} ${theme.borderHover} p-4 shadow-sm algolens-card-interactive flex flex-col justify-between gap-3`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${theme.badge}`}>
                        {entry.familyLabel}
                      </span>
                      {status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 light:text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Completed</span>
                        </span>
                      ) : status === 'in_progress' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400 light:text-amber-700">
                          <Clock className="w-3 h-3" />
                          <span>In Progress</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-[#8B949E] light:text-slate-600 truncate max-w-[140px]">
                          {entry.subCategory}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900 group-hover:text-cyan-400 light:group-hover:text-cyan-700 transition-colors">
                      {entry.name}
                    </h3>

                    <p className="text-xs text-[#8B949E] light:text-slate-600 line-clamp-2 leading-relaxed">
                      {entry.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#2B313A]/60 light:border-slate-200/80 text-[11px] font-mono tabular-nums">
                    <span className="text-[#8B949E] light:text-slate-600 truncate">
                      {entry.timeComplexity ? `Time: ${entry.timeComplexity}` : '5-Language Source'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <BookmarkButton algorithmId={entry.id} algorithmName={entry.name} compact />
                      <span className={`inline-flex items-center gap-1 font-semibold ${theme.accentText}`}>
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          {visibleLimit < filteredAlgorithms.length && (
            <div ref={loadMoreSentinelRef} className="flex items-center justify-center pt-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => Math.min(filteredAlgorithms.length, prev + 48))}
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50"
              >
                Show More ({filteredAlgorithms.length - visibleLimit} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredAlgorithms.length)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono text-[#8B949E] light:text-slate-600 hover:text-cyan-400"
              >
                Show All ({filteredAlgorithms.length})
              </button>
            </div>
          )}
          </div>
        )
      )}

      {/* Engine Demonstration Harness Callout */}
      <BentoCard className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-500/15 text-slate-300 light:bg-slate-100 light:text-slate-700 border border-slate-500/25 light:border-slate-200 shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
              Array Operations Engine Demonstration (+1 Diagnostic Route)
            </div>
            <p className="text-xs text-[#8B949E] light:text-slate-600">
              Alongside the {summary.totalCurriculumEntries} curriculum entries, this deterministic harness demonstrates core frame playback, comparisons, and swaps.
            </p>
          </div>
        </div>
        <Link
          to="/workspace/arrays"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1B222C] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50 shrink-0 algolens-press"
        >
          <span>Open Engine Demo</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </BentoCard>
    </div>
  );
}
