import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Search, ArrowRight, Library, RotateCcw } from 'lucide-react';
import { getSavedAlgorithmEntries } from '../services/bookmarkService.js';
import { getCurriculumSummary } from '../data/curriculumSummary.js';
import { getCategoryTheme } from '../styles/categoryTheme.js';
import { BookmarkButton } from '../components/ui/BookmarkButton.jsx';
import { BentoCard } from '../components/ui/SurfacePrimitives.jsx';
import { useOptionalAuth } from '../hooks/useAuth.js';

export function SavedAlgorithmsPage() {
  const { user, isAuthenticated, syncStatus } = useOptionalAuth();
  const [savedEntries, setSavedEntries] = useState(() => getSavedAlgorithmEntries());
  const [query, setQuery] = useState('');
  const [selectedFamily, setSelectedFamily] = useState('all');
  const summary = useMemo(() => getCurriculumSummary(), []);

  useEffect(() => {
    setSavedEntries(getSavedAlgorithmEntries());
    const refresh = () => setSavedEntries(getSavedAlgorithmEntries());
    window.addEventListener('algolens:storage-updated', refresh);
    return () => window.removeEventListener('algolens:storage-updated', refresh);
  }, [user?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedEntries.filter((entry) => {
      if (selectedFamily !== 'all' && entry.familyKey !== selectedFamily) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.familyLabel.toLowerCase().includes(q) ||
        (entry.subCategory || '').toLowerCase().includes(q)
      );
    });
  }, [savedEntries, query, selectedFamily]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
            <Bookmark className="w-4 h-4" />
            <span>
              {isAuthenticated
                ? `Account Bookmarks (${syncStatus === 'up_to_date' ? 'Synced' : 'Local cache'})`
                : 'Local Guest Bookmarks'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Saved Algorithms
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
            Bookmark algorithms across the library and workspaces for quick revision.
          </p>
        </div>

        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E6EDF3] hover:bg-white text-[#0D1117] light:bg-slate-900 light:hover:bg-slate-800 light:text-white text-xs font-semibold algolens-press self-start sm:self-auto"
        >
          <Library className="w-3.5 h-3.5" />
          <span>Browse 184 Algorithms</span>
        </Link>
      </div>

      {savedEntries.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedFamily('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                selectedFamily === 'all'
                  ? 'bg-[#E6EDF3] text-[#0D1117] border-[#E6EDF3] light:bg-slate-900 light:text-white'
                  : 'bg-[#141920] light:bg-white text-[#8B949E] light:text-slate-600 border-[#2B313A] light:border-slate-200'
              }`}
            >
              All ({savedEntries.length})
            </button>
            {summary.families
              .filter((fam) => savedEntries.some((e) => e.familyKey === fam.key))
              .map((fam) => (
                <button
                  key={fam.key}
                  type="button"
                  onClick={() => setSelectedFamily(fam.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    selectedFamily === fam.key
                      ? fam.theme.badge
                      : 'bg-[#141920] light:bg-white text-[#8B949E] light:text-slate-600 border-[#2B313A] light:border-slate-200'
                  }`}
                >
                  {fam.title}
                </button>
              ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter saved algorithms..."
              aria-label="Filter saved algorithms"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      )}

      {savedEntries.length === 0 ? (
        <BentoCard className="p-8 text-center space-y-3">
          <Bookmark className="w-8 h-8 text-[#8B949E] light:text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-[#E6EDF3] light:text-slate-900">
            No saved algorithms yet
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-md mx-auto leading-relaxed">
            Use the Save button inside any algorithm workspace or in the Algorithm Library to keep algorithms handy here.
          </p>
          <div className="pt-1">
            <Link
              to="/library"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 text-[#0D1117] text-xs font-bold"
            >
              <span>Explore Algorithm Library</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </BentoCard>
      ) : filtered.length === 0 ? (
        <BentoCard className="p-6 text-center space-y-2">
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            No saved algorithms match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedFamily('all');
            }}
            className="inline-flex items-center gap-1 text-xs text-cyan-400 light:text-cyan-700 hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset filter</span>
          </button>
        </BentoCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((entry) => {
            const theme = getCategoryTheme(entry.familyKey);
            return (
              <BentoCard key={entry.id} className="p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono border ${theme.badge}`}>
                      {entry.familyLabel}
                    </span>
                    <Link to={entry.path} className="block group">
                      <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900 group-hover:text-cyan-400 light:group-hover:text-cyan-700 transition-colors">
                        {entry.name}
                      </h2>
                    </Link>
                    {entry.description && (
                      <p className="text-xs text-[#8B949E] light:text-slate-600 line-clamp-2">
                        {entry.description}
                      </p>
                    )}
                  </div>
                  <BookmarkButton algorithmId={entry.id} algorithmName={entry.name} compact />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#2B313A]/70 light:border-slate-200 text-xs">
                  <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
                    {entry.subCategory || entry.familyLabel}
                  </span>
                  <Link
                    to={entry.path}
                    className="inline-flex items-center gap-1 text-cyan-400 light:text-cyan-700 font-semibold hover:underline"
                  >
                    <span>Open workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </BentoCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
