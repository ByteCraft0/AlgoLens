import { useMemo, useState } from 'react';
import { Info, Code2, CheckCircle2, Github, Scale, Cpu, Layers, BookOpen } from 'lucide-react';
import { getCurriculumSummary } from '../data/curriculumSummary.js';
import { AnimatedLogo } from '../components/ui/MotionPrimitives.jsx';
import { getAccountScopedStorageKey } from '../services/storageService.js';

const ONBOARDING_KEY = 'algolens_onboarding_dismissed_v1';

const ONBOARDING_TOPICS = [
  ['Explore Algorithms', 'Browse 184 canonical algorithms across 10 hubs under Explore Algorithms or press Ctrl/Cmd+K.'],
  ['Deterministic Playback', 'Use Play, Pause, Step Forward/Backward, Restart, and timeline scrubbing without altering algorithm outputs.'],
  ['Memory & Hardware', 'Inspect educational stack frames, heap blocks, and CPU cache simulation in workspaces and Hardware Labs.'],
  ['Practice Arena', 'Test understanding with concept checks, C debugging exercises, complexity scaling, and next-step predictions.'],
  ['Systems Laboratories', 'Experiment with Trie Autocomplete, Dijkstra/A*, Consistent Hashing, and LRU/FIFO Cache in /labs.'],
  ['Compare & Race', 'Use Comparison Arena for category labs or Race Arena (/race) to race 2–6 compatible algorithms side by side.'],
  ['Stress Testing', 'Use Stress-Test Arena (/stress-test) to sweep input sizes with independent correctness oracles and JSON/CSV export.'],
  ['Code Studio', 'Write and time-travel debug in /code-studio using the isolated Educational JS Subset interpreter with breakpoints.'],
  ['Execution Limits', 'Code Studio enforces 5,000 instructions, 48 stack frames, 256-item arrays, and a 3,000 ms worker timeout.'],
  ['Local vs Synced Data', 'Code Studio drafts and experiment histories stay local-only in your browser; progress and bookmarks sync when signed in.'],
];

export function AboutPage() {
  const summary = useMemo(() => getCurriculumSummary(), []);
  const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(getAccountScopedStorageKey(ONBOARDING_KEY)) === 'true';
    } catch {
      return false;
    }
  });

  const setDismissed = (val) => {
    setOnboardingDismissed(val);
    try {
      window.localStorage.setItem(getAccountScopedStorageKey(ONBOARDING_KEY), String(val));
    } catch {
      // Ignore
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header with Animated Brand Showcase */}
      <div className="border-b border-[#2B313A] light:border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-cyan-400 light:text-cyan-700 text-xs font-mono">
            <Info className="w-4 h-4" />
            <span>About AlgoLens • v5.0.0</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Visualize. Understand. Implement.
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed max-w-2xl">
            An open-source interactive computer science laboratory built as The Instrument Bench—combining deterministic algorithm tracing, multi-language reference code, and comparative analysis.
          </p>
        </div>

        <AnimatedLogo size="lg" animate />
      </div>

      {/* Platform Inventory Snapshot (moved from learner dashboard) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center font-mono tabular-nums">
        {[
          ['Curriculum Entries', summary.totalCurriculumEntries],
          ['Workspace Routes', `${summary.totalActiveWorkspaces} (+1 Demo)`],
          ['Native Sources', summary.totalNativeSources],
          ['Languages', 5],
          ['Standalone Libs', summary.standaloneLibraries],
          ['WASM Pilots', summary.wasmPilots],
        ].map(([label, val]) => (
          <div
            key={label}
            className="rounded-xl bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 p-3 space-y-1"
          >
            <div className="text-lg font-bold text-cyan-400 light:text-cyan-700">{val}</div>
            <div className="text-[10px] text-[#8B949E] light:text-slate-600">{label}</div>
          </div>
        ))}
      </div>

      {/* Contextual Help & Onboarding Guide (dismissible & reopenable) */}
      <div className="p-6 rounded-2xl bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
            <span>Quick-Start Guide &amp; Platform Help</span>
          </h2>
          <button
            type="button"
            onClick={() => setDismissed(!onboardingDismissed)}
            className="text-xs font-mono text-cyan-400 light:text-cyan-700 hover:underline"
          >
            {onboardingDismissed ? 'Reopen Guide' : 'Dismiss Guide'}
          </button>
        </div>
        {!onboardingDismissed && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#8B949E] light:text-slate-600">
            {ONBOARDING_TOPICS.map(([title, desc]) => (
              <div key={title} className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3 space-y-1">
                <div className="font-semibold text-[#E6EDF3] light:text-slate-900">{title}</div>
                <p className="leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Keyboard & Workspace Help */}
      <div className="p-6 rounded-2xl bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 light:text-emerald-700" />
          <span>Workspace Shortcuts &amp; Navigation Help</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#8B949E] light:text-slate-600">
          <div><kbd className="px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 font-mono text-[10px]">Ctrl/Cmd + K</kbd> — Open global search</div>
          <div><kbd className="px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 font-mono text-[10px]">Space</kbd> — Play / Pause active visualizer</div>
          <div><kbd className="px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 font-mono text-[10px]">← / →</kbd> — Step backward / forward</div>
          <div><kbd className="px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 font-mono text-[10px]">R</kbd> — Restart visualization to step 0</div>
        </div>
      </div>

      {/* Core Mission & Authorship */}
      <div className="p-6 rounded-2xl bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 flex items-center space-x-2">
          <Code2 className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
          <span>Educational Philosophy &amp; Authorship</span>
        </h2>
        <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed">
          AlgoLens is engineered to help students understand why algorithms work, how state and invariants evolve, and how asymptotic bounds translate into measurable operations—from array manipulations and pointer structures to graphs and dynamic programming.
        </p>
        <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed">
          Development follows a transparent hybrid model: foundational C references and architectural direction are human-authored, paired with human-directed, AI-assisted curriculum expansion, visualization engines, UI architecture, and automated verification suites.
        </p>
      </div>

      {/* Architectural Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400 light:text-cyan-700">
            Authenticated &amp; Account-Scoped
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Authenticated learners access account-scoped progress, bookmarks, and optional Supabase cloud synchronization backed by server-side Row Level Security (RLS), with zero third-party behavioral tracking.
          </p>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400 light:text-emerald-700">
            Deterministic Engine
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Algorithm execution runs decoupled from React rendering and animation timing, producing deterministic step frames for safe forward and backward timeline scrubbing.
          </p>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400 light:text-amber-700">
            Truthful Execution Labels
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Multi-language code viewers display reference implementations across C99, C++17, Python 3, Java 17, and JavaScript ESM without falsely claiming live in-browser compilation of every language.
          </p>
        </div>
      </div>

      {/* Standalone Libraries & WASM Pilot */}
      <div className="p-5 rounded-xl bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-xs text-[#8B949E] light:text-slate-600 space-y-3">
        <div className="font-semibold text-[#E6EDF3] light:text-slate-900 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 light:text-emerald-700" />
          <span>Curriculum, Standalone Libraries &amp; WebAssembly Pilot (v5.0.0)</span>
        </div>
        <p className="leading-relaxed">
          All {summary.totalCurriculumEntries} curriculum entries span 10 hubs: Sorting (25), Searching (20), Two Pointers (14), Sliding Window (15), Strings (15), Linked Structures (25), Trees (21), Hashing (4), Graphs (20), and Advanced Algorithms (25: 3 Recursion, 6 Backtracking, 6 Greedy, 10 DP), backed by {summary.totalNativeSources} standalone native source files under <code className="text-[#E6EDF3] light:text-slate-800">implementations/</code> and {summary.laboratories.length} Comparison Laboratories.
        </p>
        <div className="flex items-start gap-2">
          <Layers className="w-4 h-4 text-cyan-400 light:text-cyan-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#E6EDF3] light:text-slate-900">5 Standalone Libraries:</strong>{' '}
            <code>libalgolens.a</code> (C99), <code>libalgolens_cpp.a</code> (C++17), <code>algolens</code> (Python 3), <code>org.algolens</code> (Java 17 JAR), and <code>@algolens/native-js</code> (ESM) under <code>libraries/</code>.
          </p>
        </div>
        <div className="flex items-start gap-2">
          <Cpu className="w-4 h-4 text-amber-400 light:text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#E6EDF3] light:text-slate-900">WebAssembly Execution Pilot:</strong>{' '}
            10 C99 kernels (Bubble Sort, Merge Sort, Linear Search, Iterative Binary Search, Move Zeroes, Pair with Target Sum, Maximum Sum Subarray of Size K, Sliding Window Maximum, KMP, and Manacher&apos;s Algorithm) support compiled WASM execution with transparent automatic JavaScript fallback when compiled artifacts are absent or unsupported.
          </p>
        </div>
      </div>

      {/* License & Open Source */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 text-xs">
        <div className="flex items-center gap-2 text-[#8B949E] light:text-slate-600">
          <Scale className="w-4 h-4 text-emerald-400 light:text-emerald-700" />
          <span>Distributed under the MIT License • Contributions welcome via issues and pull requests.</span>
        </div>
        <a
          href="https://github.com/ByteCraft0/AlgoLens"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C2128] light:bg-white border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 hover:border-cyan-400 font-medium"
        >
          <Github className="w-3.5 h-3.5" />
          <span>ByteCraft0 / AlgoLens</span>
        </a>
      </div>
    </div>
  );
}
