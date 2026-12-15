import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompare, Cpu, HardDrive, Layers, Search, Compass, Network } from 'lucide-react';
import { getCurriculumSummary } from '../data/curriculumSummary.js';
import { getCategoryTheme } from '../styles/categoryTheme.js';
import { AccentBadge } from '../components/ui/SurfacePrimitives.jsx';
import { CategoryIllustration } from '../components/ui/CategoryIllustrations.jsx';

const HARDWARE_LABS = [
  {
    id: 'memory-layout-lab',
    title: 'Memory Layout Laboratory',
    path: '/labs/memory-layout',
    badge: 'Address & Heap',
    description:
      'Explore contiguous array addressing, element byte widths, aligned block allocation, release reuse, and controlled bounds diagnostics.',
    icon: HardDrive,
  },
  {
    id: 'stack-heap-lab',
    title: 'Stack & Heap Laboratory',
    path: '/labs/stack-heap',
    badge: 'Lifetimes & Pointers',
    description:
      'Step through function call frames, return values, and dynamic heap node lifetimes across stack unwinding.',
    icon: Layers,
  },
  {
    id: 'cpu-cache-lab',
    title: 'CPU Cache Laboratory',
    path: '/labs/cpu-cache',
    badge: 'Locality & Sets',
    description:
      'Experiment with direct-mapped, set-associative, and fully associative LRU/FIFO caches across sequential and strided accesses.',
    icon: Cpu,
  },
];

const SYSTEMS_LABS = [
  {
    id: 'sys-autocomplete-lab',
    title: 'Trie Autocomplete Engine',
    path: '/labs/autocomplete',
    badge: 'Prefix Search & Pruning',
    description:
      'Interactive trie insertion, deletion with node pruning, deterministic suggestion ranking, and linear-scan comparison.',
    icon: Search,
  },
  {
    id: 'sys-pathfinding-lab',
    title: 'Dijkstra & A* Route Planner',
    path: '/labs/pathfinding',
    badge: 'Grid & Road Graph',
    description:
      'Compare Dijkstra and A* with admissible heuristics across interactive obstacle grids and editable weighted road networks.',
    icon: Compass,
  },
  {
    id: 'sys-consistent-hashing-lab',
    title: 'Consistent Hashing Ring',
    path: '/labs/consistent-hashing',
    badge: 'Virtual Nodes & Sharding',
    description:
      'Visualize 32-bit hash rings, virtual-node distribution, server additions/removals, and key remapping vs modulo hashing.',
    icon: Network,
  },
  {
    id: 'sys-lru-cache-lab',
    title: 'LRU Cache & Memory Management',
    path: '/labs/lru-cache',
    badge: 'Hash Map + DLL vs FIFO',
    description:
      'Step through O(1) application-level LRU get/put operations, recency promotion, and capacity eviction vs FIFO.',
    icon: Layers,
  },
  {
    id: 'sys-custom-visualizer',
    title: 'Custom Source-to-Visualization Lab',
    path: '/labs/custom-visualizer',
    badge: 'AST Trace Visualization',
    description:
      'Convert Educational JavaScript execution traces into interactive array and variable frame-by-frame visualizations.',
    icon: Cpu,
  },
  {
    id: 'sys-cross-language-benchmark',
    title: 'Cross-Language Benchmark Lab',
    path: '/labs/cross-language-benchmark',
    badge: 'C99 / C++17 / Java / Python / JS',
    description:
      'Measure compilation and execution durations sequentially across local browser runtimes on identical seeded datasets.',
    icon: GitCompare,
  },
];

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

      {/* P03 Memory & Hardware Intelligence Laboratories */}
      <div className="pt-4 border-t border-[#2B313A] light:border-slate-200 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
            <Cpu className="w-4 h-4" />
            <span>3 Memory &amp; Hardware Intelligence Laboratories</span>
          </div>
          <h2 className="text-lg font-bold text-[#E6EDF3] light:text-slate-900">
            Simulated Memory, Stack &amp; CPU Cache Labs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HARDWARE_LABS.map((lab) => {
            const Icon = lab.icon;
            return (
              <Link
                key={lab.id}
                to={lab.path}
                className="group rounded-xl bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 hover:border-cyan-400 p-5 shadow-sm flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-200 text-[10px] font-mono text-cyan-400 light:text-cyan-700 font-semibold">
                      {lab.badge}
                    </span>
                    <Icon className="w-4 h-4 text-[#8B949E] light:text-slate-600 group-hover:text-cyan-400 light:group-hover:text-cyan-700" />
                  </div>
                  <h3 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 group-hover:text-cyan-400 light:group-hover:text-cyan-700 transition-colors">
                    {lab.title}
                  </h3>
                  <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
                    {lab.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#2B313A]/60 light:border-slate-200/80 text-xs font-medium text-[#E6EDF3] light:text-slate-800">
                  <span>Open Hardware Lab</span>
                  <ArrowRight className="w-4 h-4 text-[#8B949E] light:text-slate-500 group-hover:translate-x-0.5 group-hover:text-cyan-400 light:group-hover:text-cyan-700 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* P05 Real-World Systems Laboratories */}
      <div className="pt-4 border-t border-[#2B313A] light:border-slate-200 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 light:text-emerald-700">
            <Network className="w-4 h-4" />
            <span>4 Real-World Systems Laboratories (16 Total Labs)</span>
          </div>
          <h2 className="text-lg font-bold text-[#E6EDF3] light:text-slate-900">
            Real-World Systems
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {SYSTEMS_LABS.map((lab) => {
            const Icon = lab.icon;
            return (
              <Link
                key={lab.id}
                to={lab.path}
                className="group rounded-xl bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 hover:border-emerald-400 p-5 shadow-sm flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-200 text-[10px] font-mono text-emerald-400 light:text-emerald-700 font-semibold">
                      {lab.badge}
                    </span>
                    <Icon className="w-4 h-4 text-[#8B949E] light:text-slate-600 group-hover:text-emerald-400 light:group-hover:text-emerald-700" />
                  </div>
                  <h3 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 group-hover:text-emerald-400 light:group-hover:text-emerald-700 transition-colors">
                    {lab.title}
                  </h3>
                  <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
                    {lab.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#2B313A]/60 light:border-slate-200/80 text-xs font-medium text-[#E6EDF3] light:text-slate-800">
                  <span>Launch Systems Lab</span>
                  <ArrowRight className="w-4 h-4 text-[#8B949E] light:text-slate-500 group-hover:translate-x-0.5 group-hover:text-emerald-400 light:group-hover:text-emerald-700 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
