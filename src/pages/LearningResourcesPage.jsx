import { Link } from 'react-router-dom';
import {
  Map,
  BarChart2,
  Code2,
  Compass,
  Database,
  HelpCircle,
  ArrowRight,
  BookOpen,
} from 'lucide-react';

const RESOURCE_CARDS = [
  {
    id: 'roadmap',
    title: 'DSA Learning Roadmap',
    desc: 'Complete 6-phase curriculum sequence from sorting & searching through trees, graphs, and dynamic programming.',
    to: '/resources/roadmap',
    icon: Map,
    accent: 'text-cyan-400 light:text-cyan-700',
  },
  {
    id: 'complexity',
    title: 'Time & Space Complexity Reference',
    desc: 'Asymptotic growth behavior, Big O curves, and theoretical vs. measured operation counts.',
    to: '/resources/complexity',
    icon: BarChart2,
    accent: 'text-orange-400 light:text-orange-700',
  },
  {
    id: 'patterns',
    title: 'Algorithm Design Patterns',
    desc: 'Core problem-solving templates: divide-and-conquer, two-pointers, sliding window, greedy choice, and DP states.',
    to: '/resources/patterns',
    icon: Compass,
    accent: 'text-emerald-400 light:text-emerald-700',
  },
  {
    id: 'data-structures-guide',
    title: 'Data Structure Reference',
    desc: 'Memory layout, pointer invariants, and operation costs for linked lists, stacks, queues, trees, and hash tables.',
    to: '/resources/data-structures-guide',
    icon: Database,
    accent: 'text-sky-400 light:text-sky-700',
  },
  {
    id: 'languages',
    title: 'Multi-Language Reference',
    desc: 'Canonical implementation conventions across C99, C++17, JavaScript ESM, Python 3, and Java 17.',
    to: '/resources/languages',
    icon: Code2,
    accent: 'text-indigo-400 light:text-indigo-700',
  },
  {
    id: 'help',
    title: 'Help, Shortcuts & Architecture',
    desc: 'Workspace keyboard navigation, playback controls, WASM execution modes, and privacy documentation.',
    to: '/help',
    icon: HelpCircle,
    accent: 'text-slate-400 light:text-slate-600',
  },
];

export function LearningResourcesPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <header className="border-b border-[#30363D] light:border-slate-200 pb-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400 light:text-teal-700">
          <BookOpen className="w-4 h-4" />
          <span>Educational Reference Library</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
          Learning Resources
        </h1>
        <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
          Structured curriculum guides, asymptotic complexity references, and multi-language implementation conventions.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {RESOURCE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.id}
              to={card.to}
              className="group rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:bg-[#212830] light:hover:bg-slate-50 hover:border-[#3D444D] p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Icon className={`w-5 h-5 ${card.accent}`} />
                  <ArrowRight className="w-4 h-4 text-[#8B949E] group-hover:text-[#E6EDF3] light:group-hover:text-slate-900 transition-colors" />
                </div>
                <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
                  {card.title}
                </h2>
                <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <span className="text-[11px] font-mono text-cyan-400 light:text-cyan-700">
                Open guide →
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
