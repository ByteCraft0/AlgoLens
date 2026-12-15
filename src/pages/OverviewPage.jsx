import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Flame,
  Activity,
  Compass,
  CheckCircle2,
  Map,
  BarChart2,
  Code2,
  Sparkles,
  Library,
  Play,
} from 'lucide-react';
import {
  getStoredProgress,
  getStoredActivity,
  getRecentWorkspaces,
  getDailyActivityMap,
  getSavedAlgorithmIds,
} from '../services/storageService.js';
import {
  computeDailyProgressStats,
  selectContinueLearning,
  selectDailyRecommendation,
} from '../services/learningMetrics.js';
import { PersonalizedGreeting } from '../components/dashboard/PersonalizedGreeting.jsx';
import { MonthlyActivityCalendar } from '../components/dashboard/MonthlyActivityCalendar.jsx';
import { CategoryIllustration } from '../components/ui/CategoryIllustrations.jsx';
import { CURRICULUM_COUNTS } from '../data/curriculumSummary.js';
import { listRecentExperiments } from '../experiment/experimentStorage.js';
import { listCodeDrafts } from '../codestudio/draftStorage.js';
import { listProjects } from '../codestudio/projectStorage.js';

const CATEGORY_KEY_BY_LABEL = {
  Sorting: 'sorting',
  Searching: 'searching',
  'Two Pointers': 'twoPointers',
  'Sliding Window': 'slidingWindow',
  Strings: 'strings',
  'Linked Structures': 'dataStructures',
  Trees: 'trees',
  Hashing: 'hashing',
  Graphs: 'graphs',
  'Advanced Algorithms': 'advanced',
};

function formatDateLabel() {
  try {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function OverviewPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [recentActivity, setRecentActivity] = useState(getStoredActivity);
  const [recentWorkspaces, setRecentWorkspaces] = useState(getRecentWorkspaces);
  const [dailyMap, setDailyMap] = useState(getDailyActivityMap);
  const [savedIds, setSavedIds] = useState(getSavedAlgorithmIds);
  const [recentExperiments, setRecentExperiments] = useState(listRecentExperiments);
  const [recentDrafts, setRecentDrafts] = useState(listCodeDrafts);
  const [recentProjects, setRecentProjects] = useState(listProjects);

  useEffect(() => {
    const refreshData = () => {
      setProgress(getStoredProgress());
      setRecentActivity(getStoredActivity());
      setRecentWorkspaces(getRecentWorkspaces());
      setDailyMap(getDailyActivityMap());
      setSavedIds(getSavedAlgorithmIds());
      setRecentExperiments(listRecentExperiments());
      setRecentDrafts(listCodeDrafts());
      setRecentProjects(listProjects());
    };
    refreshData();
    window.addEventListener('algolens:storage-updated', refreshData);
    return () => window.removeEventListener('algolens:storage-updated', refreshData);
  }, []);

  const totalCurriculumEntries = useMemo(
    () => Object.values(CURRICULUM_COUNTS).reduce((sum, n) => sum + n, 0),
    []
  );

  const stats = useMemo(
    () =>
      computeDailyProgressStats({
        progress,
        recentActivity,
        dailyMap,
      }),
    [progress, recentActivity, dailyMap]
  );

  const continueItem = useMemo(
    () => selectContinueLearning({ recentWorkspaces, progress }),
    [recentWorkspaces, progress]
  );

  const recommendation = useMemo(
    () =>
      selectDailyRecommendation({
        savedIds,
        recentActivity,
        progress,
      }),
    [savedIds, recentActivity, progress]
  );

  const continueCategoryKey =
    CATEGORY_KEY_BY_LABEL[continueItem?.category] || 'sorting';

  const resources = [
    {
      title: 'DSA Learning Roadmap',
      desc: 'Structured 6-phase curriculum path from sorting to DP.',
      to: '/resources/roadmap',
      icon: Map,
      accent: 'text-cyan-400 light:text-cyan-700',
    },
    {
      title: 'Complexity Reference',
      desc: 'Asymptotic time & space bounds with interactive growth plots.',
      to: '/resources/complexity',
      icon: BarChart2,
      accent: 'text-orange-400 light:text-orange-700',
    },
    {
      title: 'Multi-Language Guide',
      desc: 'Conventions across C99, C++17, JavaScript, Python 3 & Java 17.',
      to: '/resources/languages',
      icon: Code2,
      accent: 'text-indigo-400 light:text-indigo-700',
    },
    {
      title: 'Problem-Solving Patterns',
      desc: 'Two-pointers, sliding window, divide-and-conquer & graph invariants.',
      to: '/resources/patterns',
      icon: Compass,
      accent: 'text-emerald-400 light:text-emerald-700',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Section A: Personalized Greeting */}
      <PersonalizedGreeting>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-md bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 text-[11px] font-mono text-[#8B949E] light:text-slate-600">
            {formatDateLabel()}
          </span>
          <Link
            to="/algorithms"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6EDF3] hover:bg-white text-[#0D1117] light:bg-slate-900 light:hover:bg-slate-800 light:text-white text-xs font-semibold algolens-press"
          >
            <Library className="w-3.5 h-3.5" />
            <span>Explore Algorithms</span>
          </Link>
        </div>
      </PersonalizedGreeting>

      {/* Section B: Daily Progress */}
      <section aria-label="Daily learning progress" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:border-cyan-500/40 transition-colors p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">Activity Today</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900 mt-0.5">
              {stats.todaySessions}
            </div>
          </div>
          <Activity className="w-4 h-4 text-cyan-400 light:text-cyan-700 shrink-0" />
        </div>

        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:border-sky-500/40 transition-colors p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">Explored Today</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900 mt-0.5">
              {stats.exploredTodayCount}
            </div>
          </div>
          <Compass className="w-4 h-4 text-sky-400 light:text-sky-700 shrink-0" />
        </div>

        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:border-amber-500/40 transition-colors p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">Learning Streak</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900 mt-0.5">
              {stats.currentStreak} day{stats.currentStreak === 1 ? '' : 's'}
            </div>
          </div>
          <Flame className="w-4 h-4 text-amber-400 light:text-amber-700 shrink-0" />
        </div>

        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:border-emerald-500/40 transition-colors p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600">Completed</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900 mt-0.5">
              {stats.completedCount} / {totalCurriculumEntries}
            </div>
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-400 light:text-emerald-700 shrink-0" />
        </div>
      </section>

      {/* Sections C & D: Continue Learning + Monthly Activity Calendar side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Section C: Continue Learning */}
        <section
          aria-label="Continue learning"
          data-testid="continue-learning-card"
          className="lg:col-span-7 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 light:text-cyan-700 font-semibold">
                {continueItem ? 'Continue Learning' : 'Start Learning'}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#E6EDF3] light:text-slate-900 truncate">
                {continueItem ? continueItem.title : 'Quick Sort (Hoare Partition)'}
              </h2>
              <p className="text-xs text-[#8B949E] light:text-slate-600">
                {continueItem
                  ? `${continueItem.category}${
                      continueItem.lastVisited
                        ? ` • Last visited ${new Date(continueItem.lastVisited).toLocaleDateString()}`
                        : ''
                    }`
                  : 'Begin your curriculum with an interactive sorting partition trace and 5-language code inspector.'}
              </p>
            </div>

            <div className="hidden sm:flex shrink-0 w-24 h-16 rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 items-center justify-center p-1.5">
              <CategoryIllustration categoryKey={continueCategoryKey} />
            </div>
          </div>

          <div className="pt-3 border-t border-[#30363D] light:border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#8B949E] light:text-slate-600">
              {continueItem
                ? 'Opens the dedicated algorithm workspace with saved preferences.'
                : 'No prior activity recorded for this account yet.'}
            </span>
            <Link
              to={continueItem ? continueItem.path : '/workspace/sorting/quick-sort-hoare'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold transition-colors algolens-press"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{continueItem ? 'Continue Learning' : 'Start Learning'}</span>
            </Link>
          </div>
        </section>

        {/* Section D: Monthly Activity Calendar */}
        <div className="lg:col-span-5">
          <MonthlyActivityCalendar dailyMap={dailyMap} />
        </div>
      </div>

      {/* Section E: Curated Learning Resources */}
      <section aria-label="Learning resources" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Learning Resources
          </h2>
          <Link to="/resources" className="text-xs text-cyan-400 light:text-cyan-700 hover:underline">
            All resources →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {resources.map((res) => {
            const Icon = res.icon;
            return (
              <Link
                key={res.to}
                to={res.to}
                className="group rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:bg-[#212830] light:hover:bg-slate-50 hover:border-[#3D444D] p-3.5 space-y-1.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className={`w-4 h-4 ${res.accent}`} />
                  <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] group-hover:text-[#E6EDF3] light:group-hover:text-slate-900 transition-colors" />
                </div>
                <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
                  {res.title}
                </div>
                <p className="text-[11px] text-[#8B949E] light:text-slate-600 leading-snug">
                  {res.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section F: Daily Revision / Recommendation */}
      <section
        aria-label="Daily recommendation"
        className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 text-indigo-400 light:text-indigo-700 shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
              Recommended next: {recommendation.title}
            </div>
            <div className="text-[11px] text-[#8B949E] light:text-slate-600 truncate">
              {recommendation.reason}
            </div>
          </div>
        </div>

        <Link
          to={recommendation.to}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3D444D] light:border-slate-300 bg-[#212830] light:bg-slate-50 hover:border-cyan-500/50 text-xs font-medium text-[#E6EDF3] light:text-slate-900 shrink-0"
        >
          <span>Open</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Section G: Recent Experiments & Code Studio Drafts (only shown when recorded) */}
      {(recentExperiments.length > 0 || recentDrafts.length > 0) && (
        <section aria-label="Recent experiments and drafts" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                Recent Experiments
              </span>
              <Link to="/race" className="text-cyan-400 light:text-cyan-700 hover:underline">
                Open Race Arena →
              </Link>
            </div>
            {recentExperiments.length === 0 ? (
              <p className="text-xs text-[#8B949E]">No recorded race or stress-test runs yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {recentExperiments.slice(0, 3).map((exp) => (
                  <li key={exp.id} className="flex items-center justify-between gap-2 border-t border-[#30363D]/60 light:border-slate-200 pt-1.5">
                    <span className="font-medium text-[#E6EDF3] light:text-slate-900 truncate">{exp.title}</span>
                    <span className="font-mono text-[11px] text-[#8B949E] shrink-0">{exp.summary}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                Developer Studio Projects & Drafts
              </span>
              <Link to="/code-studio" className="text-cyan-400 light:text-cyan-700 hover:underline">
                Open Developer Studio →
              </Link>
            </div>
            {recentProjects.length === 0 && recentDrafts.length === 0 ? (
              <p className="text-xs text-[#8B949E]">No local projects or drafts saved yet.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {recentProjects.slice(0, 3).map((proj) => (
                  <li key={proj.id} className="flex items-center justify-between gap-2 border-t border-[#30363D]/60 light:border-slate-200 pt-1.5">
                    <span className="font-medium text-[#E6EDF3] light:text-slate-900 truncate">
                      {proj.name} ({proj.files.length} {proj.files.length === 1 ? 'file' : 'files'})
                    </span>
                    <span className="font-mono text-[11px] text-[#8B949E] shrink-0">Project</span>
                  </li>
                ))}
                {recentDrafts.slice(0, 2).map((draft) => (
                  <li key={draft.id} className="flex items-center justify-between gap-2 border-t border-[#30363D]/60 light:border-slate-200 pt-1.5">
                    <span className="font-medium text-[#E6EDF3] light:text-slate-900 truncate">{draft.title}</span>
                    <span className="font-mono text-[11px] text-[#8B949E] shrink-0">Draft</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export const DashboardPage = OverviewPage;
