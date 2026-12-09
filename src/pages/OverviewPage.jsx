import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  GitCompare,
  Compass,
  BarChart2,
  Info,
  History,
  Library,
  Sparkles,
  BookOpen,
  Wrench,
} from 'lucide-react';
import { getCurriculumSummary } from '../data/curriculumMeta.js';
import {
  getStoredProgress,
  getStoredActivity,
  getRecentWorkspaces,
  getDailyActivityMap,
} from '../services/storageService.js';
import { CategoryIllustration } from '../components/ui/CategoryIllustrations.jsx';
import { ActivityHeatmap } from '../components/ui/ActivityHeatmap.jsx';
import { BentoCard, AccentBadge } from '../components/ui/SurfacePrimitives.jsx';
import { AnimatedCounter, StaggerGroup } from '../components/ui/MotionPrimitives.jsx';
import { PersonalizedGreeting } from '../components/dashboard/PersonalizedGreeting.jsx';

export function OverviewPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [recentActivity, setRecentActivity] = useState(getStoredActivity);
  const [recentWorkspaces, setRecentWorkspaces] = useState(getRecentWorkspaces);
  const [dailyMap, setDailyMap] = useState(getDailyActivityMap);
  const [hoveredFamily, setHoveredFamily] = useState(null);

  useEffect(() => {
    const refreshData = () => {
      setProgress(getStoredProgress());
      setRecentActivity(getStoredActivity());
      setRecentWorkspaces(getRecentWorkspaces());
      setDailyMap(getDailyActivityMap());
    };
    refreshData();
    window.addEventListener('algolens:storage-updated', refreshData);
    return () => window.removeEventListener('algolens:storage-updated', refreshData);
  }, []);

  const summary = useMemo(() => getCurriculumSummary(), []);

  const topicValues = Object.values(progress.topics || {});
  const completedCount = topicValues.filter((t) => t.status === 'completed').length;
  const inProgressCount = topicValues.filter((t) => t.status === 'in_progress').length;
  const personalPct = Math.round((completedCount / Math.max(1, summary.totalCurriculumEntries)) * 100);

  const featuredFamilies = summary.families.filter((f) => f.featured);
  const compactFamilies = summary.families.filter((f) => !f.featured);

  const starterRecommendations = [
    {
      path: '/workspace/sorting/quick-sort-hoare',
      title: 'Quick Sort (Hoare Partition)',
      category: 'Phase 01.4.3: Quick Sort (Hoare Partition)',
    },
    {
      path: '/workspace/searching/binary-search-iterative',
      title: 'Binary Search (Iterative)',
      category: 'Searching • O(log n)',
    },
    {
      path: '/workspace/trees/avl-tree-insertion',
      title: 'AVL Balanced Tree',
      category: 'Trees • Self-Balancing',
    },
    {
      path: '/workspace/graphs/dijkstra',
      title: "Dijkstra's Shortest Path",
      category: 'Graphs • Weighted Shortest Path',
    },
  ];

  // Separate recently studied individual algorithms from explorers/labs/tools
  const recentAlgorithms = recentWorkspaces.filter((w) => w.kind !== 'tool');
  const recentTools = recentWorkspaces.filter((w) => w.kind === 'tool').slice(0, 3);
  const continueItems =
    recentAlgorithms.length > 0 ? recentAlgorithms.slice(0, 4) : starterRecommendations;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* 1. Compact Personalized Welcome Heading & Learner Inventory Strip */}
      <PersonalizedGreeting>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums">
            <span
              title={`${summary.totalCurriculumEntries} curriculum entries + 1 Array Engine Demo (${summary.totalActiveWorkspaces} workspace routes), ${summary.totalNativeSources} source files, ${summary.standaloneLibraries} libraries, ${summary.wasmPilots} WASM pilots`}
              className="px-2.5 py-1 rounded-md bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-[#E6EDF3] light:text-slate-800"
            >
              <strong className="text-cyan-400 light:text-cyan-700">
                <AnimatedCounter value={summary.totalCurriculumEntries} />
              </strong>{' '}
              Curriculum Entries
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-600">
              <strong className="text-[#E6EDF3] light:text-slate-800">5</strong> Languages
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-600">
              <strong className="text-[#E6EDF3] light:text-slate-800">{summary.laboratories.length}</strong> Labs
            </span>
          </div>

          <Link
            to="/library"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6EDF3] hover:bg-white text-[#0D1117] light:bg-slate-900 light:hover:bg-slate-800 light:text-white text-xs font-semibold algolens-press"
          >
            <Library className="w-3.5 h-3.5" />
            <span>Browse Library</span>
          </Link>
        </div>
      </PersonalizedGreeting>

      {/* 2. Asymmetric Bento Command Center (8-col Curriculum Matrix + 4-col Personal Rail) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS: Curriculum Bento Grid + Quick Lab Strip */}
        <div className="xl:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
              Curriculum Hubs ({summary.families.length} Categories)
            </h2>
            <Link
              to="/library"
              className="text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline"
            >
              View All {summary.totalCurriculumEntries} Algorithms →
            </Link>
          </div>

          {/* Top Asymmetric Spotlight Row: 2 Compact Wide Illustrated Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {featuredFamilies.map((fam) => {
              const Icon = fam.icon;
              const isPreviewing = hoveredFamily === fam.key;
              return (
                <div
                  key={fam.key}
                  onMouseEnter={() => setHoveredFamily(fam.key)}
                  onMouseLeave={() => setHoveredFamily((prev) => (prev === fam.key ? null : prev))}
                  onFocus={() => setHoveredFamily(fam.key)}
                  onBlur={() => setHoveredFamily((prev) => (prev === fam.key ? null : prev))}
                  className={`group rounded-xl ${fam.theme.tintBg} border ${fam.theme.borderBase} ${fam.theme.borderHover} p-3.5 shadow-sm algolens-card-interactive hover:shadow-md flex flex-col justify-between gap-2.5`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md border ${fam.theme.iconBg}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <AccentBadge className={fam.theme.badge}>
                          {fam.count} Algorithms
                        </AccentBadge>
                      </div>
                      <Link to={fam.explorerPath} className="block">
                        <h3 className="text-base font-bold text-[#E6EDF3] light:text-slate-900 group-hover:underline underline-offset-4">
                          {fam.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-[#8B949E] light:text-slate-600 leading-snug line-clamp-2">
                        {fam.shortDesc}
                      </p>
                    </div>

                    <Link
                      to={fam.explorerPath}
                      aria-label={`Open ${fam.title} Explorer`}
                      className="shrink-0 rounded-lg bg-[#0D1117]/55 light:bg-white/90 border border-[#2B313A]/70 light:border-slate-200 p-1.5"
                    >
                      <CategoryIllustration
                        category={fam.key}
                        className="w-24 h-14"
                        activePreview={isPreviewing}
                        autoReveal
                      />
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2B313A]/60 light:border-slate-200/80">
                    <div className="flex flex-wrap gap-1.5">
                      {fam.quickLinks.map((ql) => (
                        <Link
                          key={ql.to}
                          to={ql.to}
                          className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#0D1117]/70 light:bg-slate-100 text-[#E6EDF3] light:text-slate-700 border border-[#2B313A] light:border-slate-200 hover:border-slate-400 transition-colors"
                        >
                          {ql.label}
                        </Link>
                      ))}
                    </div>
                    <Link
                      to={fam.explorerPath}
                      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${fam.theme.accentText}`}
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compact Illustrated Category Grid (8 remaining categories) */}
          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" stepMs={35}>
            {compactFamilies.map((fam) => {
              const Icon = fam.icon;
              const isPreviewing = hoveredFamily === fam.key;
              return (
                <Link
                  key={fam.key}
                  to={fam.explorerPath}
                  onMouseEnter={() => setHoveredFamily(fam.key)}
                  onMouseLeave={() => setHoveredFamily((prev) => (prev === fam.key ? null : prev))}
                  onFocus={() => setHoveredFamily(fam.key)}
                  onBlur={() => setHoveredFamily((prev) => (prev === fam.key ? null : prev))}
                  className={`group rounded-xl ${fam.theme.tintBg} border ${fam.theme.borderBase} ${fam.theme.borderHover} p-3.5 shadow-sm algolens-card-interactive hover:shadow-md flex flex-col justify-between gap-2.5 h-full`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md border ${fam.theme.iconBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums border ${fam.theme.badge}`}>
                      {fam.count}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#0D1117]/45 light:bg-white/85 border border-[#2B313A]/60 light:border-slate-200/90 py-1.5 px-2 flex items-center justify-center">
                    <CategoryIllustration
                      category={fam.key}
                      className="w-20 h-11"
                      activePreview={isPreviewing}
                      autoReveal
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-start justify-between gap-1">
                      <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900 leading-tight">
                        {fam.title}
                      </h3>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-[#8B949E] light:text-slate-600 line-clamp-2 leading-snug">
                      {fam.shortDesc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </StaggerGroup>

          {/* Quick Access to Existing Comparison Laboratories */}
          <BentoCard className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-amber-400 light:text-amber-700" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] light:text-slate-900">
                  Quick Access: Comparison Laboratories
                </h2>
              </div>
              <Link
                to="/labs"
                className="text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline"
              >
                All {summary.laboratories.length} Labs →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {summary.laboratories.slice(0, 5).map((lab) => (
                <Link
                  key={lab.id}
                  to={lab.path}
                  className="px-2.5 py-2 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-cyan-500/50 light:hover:border-cyan-500 transition-colors"
                >
                  <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                    {lab.title
                      .replace(' Comparison Lab', '')
                      .replace(' Technique Lab', '')
                      .replace(' Lab', '')}
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#8B949E] light:text-slate-600 truncate">
                    {lab.count} engines
                  </div>
                </Link>
              ))}
            </div>
          </BentoCard>
        </div>

        {/* RIGHT 4 COLS: Personal Learning Rail */}
        <aside className="xl:col-span-4 space-y-4">
          {/* Widget 1: Continue Learning (Algorithms) + Recent Explorers/Tools */}
          <BentoCard className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-teal-400 light:text-teal-700" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] light:text-slate-900">
                  {recentAlgorithms.length > 0 ? 'Continue Learning' : 'Recommended Start'}
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
                {recentAlgorithms.length > 0 ? 'Recent algorithms' : 'Starter picks'}
              </span>
            </div>

            <div className="space-y-1.5">
              {continueItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="group flex items-center justify-between px-3 py-2 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-cyan-500/50 light:hover:border-cyan-500 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900 truncate group-hover:text-cyan-400 light:group-hover:text-cyan-700">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#8B949E] light:text-slate-600 truncate">
                      {item.category}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500 group-hover:text-cyan-400 light:group-hover:text-cyan-700 shrink-0 ml-2" />
                </Link>
              ))}
            </div>

            {recentTools.length > 0 && (
              <div className="pt-2 border-t border-[#2B313A] light:border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                  <Wrench className="w-3 h-3" />
                  <span>Recent Explorers &amp; Labs</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recentTools.map((tool) => (
                    <Link
                      key={tool.path}
                      to={tool.path}
                      className="px-2 py-1 rounded text-[11px] bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50 truncate max-w-full"
                    >
                      {tool.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {recentActivity.length > 0 && (
              <div className="pt-2 border-t border-[#2B313A] light:border-slate-200 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                  Recent Algorithm Sessions ({recentActivity.length})
                </div>
                {recentActivity.slice(0, 2).map((act) => (
                  <div
                    key={`${act.id}-${act.timestamp}`}
                    className="flex items-center justify-between text-[11px] text-[#8B949E] light:text-slate-600"
                  >
                    <span className="truncate text-[#E6EDF3] light:text-slate-800">{act.title}</span>
                    <span className="font-mono tabular-nums shrink-0 ml-2">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </BentoCard>

          {/* Widget 2: Genuine Personal Progress vs Platform Curriculum + Compact Heatmap */}
          <BentoCard className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 light:text-emerald-700" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] light:text-slate-900">
                  Your Learning Progress
                </h2>
              </div>
              <Link
                to="/progress"
                className="text-[11px] font-medium text-cyan-400 light:text-cyan-700 hover:underline"
              >
                Manage →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-2.5">
                <div className="text-[10px] font-medium text-[#8B949E] light:text-slate-600">
                  Completed by You
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900">
                  <AnimatedCounter value={completedCount} />
                  <span className="text-xs font-normal text-[#8B949E] light:text-slate-600">
                    /{summary.totalCurriculumEntries}
                  </span>
                </div>
                <div className="text-[10px] text-[#8B949E] light:text-slate-600">
                  {inProgressCount > 0 ? `${inProgressCount} in progress` : `${personalPct}% local`}
                </div>
              </div>

              <div className="rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 p-2.5">
                <div className="text-[10px] font-medium text-[#8B949E] light:text-slate-600">
                  Curriculum Ready
                </div>
                <div className="text-lg font-bold font-mono tabular-nums text-emerald-400 light:text-emerald-700">
                  {summary.totalCurriculumEntries}
                </div>
                <div className="text-[10px] text-[#8B949E] light:text-slate-600">
                  All {summary.families.length} hubs available
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-[#1B222C] light:bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-400 light:bg-emerald-600 transition-all duration-300"
                  style={{ width: `${Math.max(personalPct, completedCount > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#2B313A] light:border-slate-200">
              <ActivityHeatmap dailyMap={dailyMap} compact />
            </div>
          </BentoCard>

          {/* Widget 3: Learning Resources */}
          <BentoCard className="p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-400 light:text-sky-700" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] light:text-slate-900">
                Learning Resources
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <Link
                to="/roadmap"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-teal-500/50 text-xs transition-colors"
              >
                <span className="flex items-center gap-2 font-medium text-[#E6EDF3] light:text-slate-900">
                  <Compass className="w-3.5 h-3.5 text-teal-400 light:text-teal-700" />
                  <span>Learning Roadmap</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500" />
              </Link>

              <Link
                to="/complexity"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-orange-500/50 text-xs transition-colors"
              >
                <span className="flex items-center gap-2 font-medium text-[#E6EDF3] light:text-slate-900">
                  <BarChart2 className="w-3.5 h-3.5 text-orange-400 light:text-orange-700" />
                  <span>Complexity Reference</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500" />
              </Link>

              <Link
                to="/workspace/arrays"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-cyan-500/50 text-xs transition-colors"
              >
                <span className="flex items-center gap-2 font-medium text-[#E6EDF3] light:text-slate-900">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
                  <span>Array Engine Demo</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500" />
              </Link>

              <Link
                to="/about"
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-slate-400 text-xs transition-colors"
              >
                <span className="flex items-center gap-2 font-medium text-[#E6EDF3] light:text-slate-900">
                  <Info className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-600" />
                  <span>Architecture &amp; Platform Inventory</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500" />
              </Link>
            </div>
          </BentoCard>
        </aside>
      </div>
    </div>
  );
}
