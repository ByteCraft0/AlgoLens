import { Info, Code2, CheckCircle2 } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-[#30363D] pb-5 space-y-2">
        <div className="flex items-center space-x-2 text-indigo-400 text-xs font-mono">
          <Info className="w-4 h-4" />
          <span>About AlgoLens</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          Visualize. Understand. Implement.
        </h1>
        <p className="text-xs sm:text-sm text-[#8B949E] leading-relaxed max-w-2xl">
          An open-source interactive computer science learning environment crafted for deep conceptual
          comprehension of data structures and algorithms.
        </p>
      </div>

      {/* Core Mission */}
      <div className="p-6 rounded-2xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <Code2 className="w-4 h-4 text-indigo-400" />
          <span>Educational Philosophy</span>
        </h2>
        <p className="text-xs sm:text-sm text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76] leading-relaxed">
          AlgoLens is designed from first principles to be more than a simple sorting visualizer.
          Our objective is to accompany students throughout their academic and professional computer
          science journey—from memory fundamentals and pointer arithmetic to dynamic programming
          and graph theory.
        </p>
        <p className="text-xs sm:text-sm text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76] leading-relaxed">
          Development follows a disciplined hybrid model: AI-assisted infrastructure for robust UI
          architecture, automated testing, and visualization engines, paired with human-led
          implementation and deep understanding of algorithmic kernels.
        </p>
      </div>

      {/* Architectural Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Zero Backend
          </div>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            100% client-side web application. No databases, telemetry, paid APIs, user accounts,
            or server dependencies. Deployable as a static bundle to GitHub Pages.
          </p>
        </div>

        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Deterministic Engine
          </div>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            Pure JavaScript execution engine completely separated from React rendering.
            Immutable historical frames guarantee bug-free forward and backward scrubbing.
          </p>
        </div>

        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Developer Dark
          </div>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            IDE-inspired professional developer aesthetic with accessible contrast, reduced-motion
            support, and full light theme persistence.
          </p>
        </div>
      </div>

      {/* Milestone & Curriculum Status */}
      <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/20 text-xs text-[#8B949E] space-y-2">
        <div className="font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Milestone Status — v1.1.0 (Phase 02.1 Complete Searching + Phase 01 Complete Sorting)</span>
        </div>
        <p className="leading-relaxed">
          AlgoLens v1.1.0 builds on the 25-algorithm Phase 01 Sorting suite by completing all 20
          Phase 02.1 Searching algorithms and variants (45 total implemented algorithms and 225
          multilingual source implementations across C99, C++, JavaScript, Python, and Java) with
          synchronized `ArrayVisualizer`, `MatrixVisualizer`, `SearchRangePanel`,
          `SearchResultPanel`, `SearchBlockVisualizer`, `SearchFormulaPanel`, `CallStackPanel`,
          `RecursionTreeVisualizer`, and dedicated Searching Explorer and Comparison Laboratory
          workspaces. Two-pointer, sliding-window, and string pattern-matching topics remain planned.
        </p>
      </div>
    </div>
  );
}
