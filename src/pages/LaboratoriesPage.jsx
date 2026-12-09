import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompare } from 'lucide-react';
import { getCurriculumSummary } from '../data/curriculumMeta.js';
import { getCategoryTheme } from '../styles/categoryTheme.js';
import { AccentBadge } from '../components/ui/SurfacePrimitives.jsx';
import { CategoryIllustration } from '../components/ui/CategoryIllustrations.jsx';

export function LaboratoriesPage() {
  const summary = useMemo(() => getCurriculumSummary(), []);
  const [hoveredLab, setHoveredLab] = useState(null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="border-b border-[#2B313A] light:border-slate-200 pb-5 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 light:text-emerald-700">
          <GitCompare className="w-4 h-4" />
          <span className="tabular-nums">{summary.laboratories.length} Implemented Comparison Laboratories</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
          Comparison Laboratory
        </h1>
        <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 max-w-2xl">
          Compare compatible algorithms side-by-side on shared inputs with synchronized playback, exact operation counts, and structural diagnostics.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.laboratories.map((lab) => {
          const theme = getCategoryTheme(lab.categoryKey);
          const isPreviewing = hoveredLab === lab.id;
          return (
            <Link
              key={lab.id}
              to={lab.path}
              onMouseEnter={() => setHoveredLab(lab.id)}
              onMouseLeave={() => setHoveredLab((prev) => (prev === lab.id ? null : prev))}
              onFocus={() => setHoveredLab(lab.id)}
              onBlur={() => setHoveredLab((prev) => (prev === lab.id ? null : prev))}
              className={`group rounded-xl ${theme.tintBg} border ${theme.borderBase} ${theme.borderHover} p-5 shadow-sm algolens-card-interactive hover:shadow-md flex flex-col justify-between gap-4`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <AccentBadge className={`${theme.badge} whitespace-nowrap shrink-0`}>
                    {lab.count} Engines
                  </AccentBadge>
                  <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600 truncate">
                    {lab.capabilities}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 group-hover:text-cyan-400 light:group-hover:text-cyan-700 transition-colors">
                      {lab.title}
                    </h2>
                    <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed line-clamp-3">
                      {lab.description}
                    </p>
                  </div>

                  <div className="shrink-0 rounded-lg bg-[#0D1117]/55 light:bg-white/90 border border-[#2B313A]/70 light:border-slate-200 p-1.5">
                    <CategoryIllustration
                      category={lab.categoryKey}
                      className="w-16 h-11"
                      activePreview={isPreviewing}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#2B313A]/60 light:border-slate-200/80 text-xs font-medium text-[#E6EDF3] light:text-slate-800">
                <span>Launch Laboratory</span>
                <ArrowRight className="w-4 h-4 text-[#8B949E] light:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-400 light:group-hover:text-cyan-700 transition-all" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
