import { Link } from 'react-router-dom';
import { Clock, Play, ArrowRight } from 'lucide-react';

export function PlannedModulePage({
  category,
  title,
  description,
  plannedAlgorithms = [],
  targetPhase = 'Upcoming Phase',
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Module Header */}
      <div className="border-b border-[#30363D] pb-5 space-y-2">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
            {category}
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#1C2128] text-[#8B949E] border border-[#30363D]">
            {targetPhase}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-[#8B949E] leading-relaxed max-w-2xl">
          {description}
        </p>
      </div>

      {/* Planned Notice Box */}
      <div className="p-5 rounded-2xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] shadow-xs space-y-4">
        <div className="flex items-center space-x-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
          <Clock className="w-4 h-4" />
          <span>Educational Module In Planned Curriculum</span>
        </div>

        <p className="text-xs text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76] leading-relaxed">
          In accordance with the AlgoLens Phase 00 scope, complete algorithmic curricula are not
          prematurely implemented. This ensures that computer science students implement and
          understand each data structure and algorithm during subsequent, independently verifiable
          milestones.
        </p>

        {/* Planned Algorithms List */}
        {plannedAlgorithms.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              Planned Algorithms for this Module:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {plannedAlgorithms.map((alg) => (
                <div
                  key={alg}
                  className="flex items-center space-x-2 p-2.5 rounded-lg bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] text-xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                    {alg}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action button to test available engine demonstration */}
        <div className="pt-3 border-t border-[#30363D]/40 flex flex-wrap items-center gap-3">
          <Link
            to="/workspace/arrays"
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Launch Active Engine Demonstration</span>
          </Link>

          <Link
            to="/roadmap"
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2128] border border-[#30363D] transition-colors"
          >
            <span>View Full Curriculum Roadmap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
