import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  RotateCcw,
  Trash2,
  Activity,
  Layers,
} from 'lucide-react';
import {
  getStoredProgress,
  getStoredActivity,
  getDailyActivityMap,
  resetStoredProgress,
  clearStoredActivity,
} from '../services/storageService.js';
import { getCurriculumSummary } from '../data/curriculumSummary.js';
import { computeLearningStreak } from '../services/learningMetrics.js';
import { getLearningAttempts, getMistakeHistory } from '../learning/learningStorage.js';
import { summarizeMasteryPortfolio } from '../learning/masteryModel.js';
import { buildRevisionRecommendations } from '../learning/revisionScheduler.js';
import { ActivityHeatmap } from '../components/ui/ActivityHeatmap.jsx';
import { MonthlyActivityCalendar } from '../components/dashboard/MonthlyActivityCalendar.jsx';

export function ProgressPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [activity, setActivity] = useState(getStoredActivity);
  const [dailyMap, setDailyMap] = useState(getDailyActivityMap);
  const [attempts, setAttempts] = useState(getLearningAttempts);
  const [mistakes, setMistakes] = useState(getMistakeHistory);
  const [confirmReset, setConfirmReset] = useState(false);
  const [allEntries, setAllEntries] = useState([]);

  const summary = useMemo(() => getCurriculumSummary(), []);

  useEffect(() => {
    let active = true;
    import('../data/curriculumMeta.js')
      .then((m) => {
        if (active && typeof m.getAllCurriculumEntries === 'function') {
          setAllEntries(m.getAllCurriculumEntries());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const refresh = () => {
      setProgress(getStoredProgress());
      setActivity(getStoredActivity());
      setDailyMap(getDailyActivityMap());
      setAttempts(getLearningAttempts());
      setMistakes(getMistakeHistory());
    };
    refresh();
    window.addEventListener('algolens:storage-updated', refresh);
    return () => window.removeEventListener('algolens:storage-updated', refresh);
  }, []);

  const handleResetProgress = () => {
    const updated = resetStoredProgress();
    setProgress(updated);
    setConfirmReset(false);
  };

  const handleClearActivity = () => {
    const updated = clearStoredActivity();
    setActivity(updated);
    setDailyMap({});
  };

  const topicsMap = useMemo(() => progress.topics || {}, [progress.topics]);
  const completedEntries = Object.entries(topicsMap).filter(
    ([, val]) => val.status === 'completed'
  );
  const inProgressEntries = Object.entries(topicsMap).filter(
    ([, val]) => val.status === 'in_progress' || val.status === 'studied'
  );
  const currentStreak = useMemo(() => computeLearningStreak(dailyMap), [dailyMap]);

  const totalHeatmapSessions = useMemo(
    () => Object.values(dailyMap).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [dailyMap]
  );

  const activeDaysCount = useMemo(
    () => Object.values(dailyMap).filter((v) => Number(v) > 0).length,
    [dailyMap]
  );

  const masteryPortfolio = useMemo(() => summarizeMasteryPortfolio(attempts), [attempts]);
  const revisionQueue = useMemo(
    () => buildRevisionRecommendations({ attempts, mistakes, limit: 4 }),
    [attempts, mistakes]
  );

  const categoryBreakdown = useMemo(() => {
    return summary.families.map((fam) => {
      const famEntries = allEntries.filter((e) => e.familyKey === fam.key);
      const completedInFam = famEntries.filter(
        (e) => topicsMap[e.id]?.status === 'completed'
      ).length;
      return {
        ...fam,
        completedInFam,
      };
    });
  }, [summary.families, allEntries, topicsMap]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#2B313A] light:border-slate-200 pb-5 gap-4">
        <div>
          <div className="flex items-center space-x-2 text-emerald-400 light:text-emerald-700 text-xs font-mono mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Local Progress Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            My Learning
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
            Account-scoped curriculum progress distinguishing completed milestones, explored/in-progress topics, streak, and daily activity.
          </p>
        </div>

        {/* Reset actions */}
        <div className="flex flex-wrap items-center gap-3">
          {confirmReset ? (
            <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-red-400 light:text-red-700">Reset all progress?</span>
              <button
                type="button"
                onClick={handleResetProgress}
                className="px-2 py-0.5 rounded text-xs bg-red-600 text-white font-medium hover:bg-red-500"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 rounded text-xs text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 hover:border-cyan-500/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Learning Records</span>
            </button>
          )}
        </div>
      </div>

      {/* Honest Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Completed
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900">
            {completedEntries.length}
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            {completedEntries.length === 0
              ? 'No topics marked completed yet.'
              : 'Topics explicitly marked completed.'}
          </p>
        </div>

        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Explored / In Progress
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-sky-400 light:text-sky-700">
            {inProgressEntries.length}
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Visited or active topics not yet completed.
          </p>
        </div>

        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Sessions &amp; Streak
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400 light:text-emerald-700">
            {totalHeatmapSessions} <span className="text-xs font-normal text-[#8B949E]">({currentStreak}d streak)</span>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Across {activeDaysCount} active day{activeDaysCount === 1 ? '' : 's'}.
          </p>
        </div>

        <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Recent Unique Topics
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-cyan-400 light:text-cyan-700">
            {activity.length}
            <span className="text-xs font-normal text-[#8B949E] light:text-slate-600"> / 10 max</span>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Most recently explored algorithms.
          </p>
        </div>
      </div>

      {/* Monthly Calendar + Contribution Heatmap + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-5">
          <MonthlyActivityCalendar dailyMap={dailyMap} />
          <div className="bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
              Daily Activity Heatmap
            </div>
            <ActivityHeatmap dailyMap={dailyMap} />
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
              <Layers className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
              <span>Category Mastery Breakdown</span>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#8B949E] light:text-slate-600">
              {summary.totalCurriculumEntries} total
            </span>
          </div>

          <div className="space-y-2">
            {categoryBreakdown.map((fam) => {
              const pct = Math.round((fam.completedInFam / Math.max(1, fam.count)) * 100);
              return (
                <div key={fam.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <Link
                      to={fam.explorerPath}
                      className="font-medium text-[#E6EDF3] light:text-slate-800 hover:text-cyan-400 light:hover:text-cyan-700"
                    >
                      {fam.title}
                    </Link>
                    <span className="font-mono tabular-nums text-[11px] text-[#8B949E] light:text-slate-600">
                      {fam.completedInFam}/{fam.count}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1B222C] light:bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${fam.theme.progressBar} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* P04 Real Assessment & Mastery Evidence */}
      <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B313A] light:border-slate-200 pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
              Practice Assessment &amp; Mastery Evidence (Local-Only)
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600">
              Derived strictly from recorded challenge attempts and mistake history (page visits do not count as mastery).
            </p>
          </div>
          <Link
            to="/practice"
            className="text-xs font-semibold text-cyan-400 light:text-cyan-700 hover:underline"
          >
            Open Practice Arena →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3">
            <div className="text-[#8B949E] light:text-slate-600">Challenges Attempted</div>
            <div className="text-lg font-bold text-[#E6EDF3] light:text-slate-900 tabular-nums">
              {masteryPortfolio.totalAttempts}
            </div>
          </div>
          <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3">
            <div className="text-[#8B949E] light:text-slate-600">Independent Solves</div>
            <div className="text-lg font-bold text-emerald-400 light:text-emerald-700 tabular-nums">
              {masteryPortfolio.independentCorrectTotal}
            </div>
          </div>
          <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3">
            <div className="text-[#8B949E] light:text-slate-600">Demonstrated Algos</div>
            <div className="text-lg font-bold text-cyan-400 light:text-cyan-700 tabular-nums">
              {masteryPortfolio.counts.demonstrated}
            </div>
          </div>
          <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-3">
            <div className="text-[#8B949E] light:text-slate-600">Revision Due</div>
            <div className="text-lg font-bold text-amber-400 light:text-amber-700 tabular-nums">
              {revisionQueue.length}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Local Activity Log */}
      <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#2B313A] light:border-slate-200 pb-3">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
            <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
              Local Activity Log
            </h2>
          </div>
          {activity.length > 0 && (
            <button
              type="button"
              onClick={handleClearActivity}
              className="text-xs text-[#8B949E] light:text-slate-600 hover:text-red-400 flex items-center space-x-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>

        {activity.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#8B949E] light:text-slate-600">
            No activity records found. Run the{' '}
            <Link to="/workspace/arrays" className="text-cyan-400 light:text-cyan-700 underline">
              Array Engine Demonstration
            </Link>{' '}
            or open any algorithm workspace to generate local learning logs.
          </div>
        ) : (
          <div className="space-y-2">
            {activity.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="flex items-center justify-between p-3 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#E6EDF3] light:text-slate-900">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                    {item.category}
                    {item.visitCount > 1 ? ` • ${item.visitCount} sessions` : ''}
                  </div>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[#8B949E] light:text-slate-600">
                  {new Date(item.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
