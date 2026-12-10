import { Link } from 'react-router-dom';
import { GitCompare, ArrowRight, Cpu } from 'lucide-react';
import { getCurriculumSummary } from '../data/curriculumSummary.js';

/**
 * Dedicated Comparison Arena hub (`/compare`) surfacing direct links into
 * all 9 comparison laboratories without bundling heavy lab engines upfront.
 */
export function ComparisonArenaPage() {
  const { laboratories } = getCurriculumSummary();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <header className="border-b border-[#30363D] light:border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 light:text-indigo-700">
            <GitCompare className="w-4 h-4" />
            <span>Side-by-Side Benchmarking</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Comparison Arena
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
            Execute compatible algorithms on identical inputs to compare measured steps, swaps, comparisons, and memory depth.
          </p>
        </div>

        <Link
          to="/workspace/sorting/compare"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold shrink-0 algolens-press"
        >
          <Cpu className="w-4 h-4" />
          <span>Launch Sorting Arena</span>
        </Link>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {laboratories.map((lab) => (
          <Link
            key={lab.id}
            to={lab.path}
            className="group rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:bg-[#212830] light:hover:bg-slate-50 hover:border-[#3D444D] p-4 flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-cyan-400 light:text-cyan-700">
                  {lab.count} Modules
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] group-hover:text-[#E6EDF3] light:group-hover:text-slate-900 transition-colors" />
              </div>
              <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
                {lab.title}
              </h2>
              <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
                {lab.description}
              </p>
            </div>
            <div className="text-[10px] font-mono text-[#8B949E] light:text-slate-500 pt-2 border-t border-[#30363D] light:border-slate-200">
              {lab.capabilities}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
