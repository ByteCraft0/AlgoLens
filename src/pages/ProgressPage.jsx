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
import { getAllCurriculumEntries, getCurriculumSummary } from '../data/curriculumMeta.js';
import { ActivityHeatmap } from '../components/ui/ActivityHeatmap.jsx';

export function ProgressPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [activity, setActivity] = useState(getStoredActivity);
  const [dailyMap, setDailyMap] = useState(getDailyActivityMap);
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(() => getCurriculumSummary(), []);
  const allEntries = useMemo(() => getAllCurriculumEntries(), []);

  useEffect(() => {
    const refresh = () => {
      setProgress(getStoredProgress());
      setActivity(getStoredActivity());
      setDailyMap(getDailyActivityMap());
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

  const totalHeatmapSessions = useMemo(
    () => Object.values(dailyMap).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [dailyMap]
  );

  const activeDaysCount = useMemo(
    () => Object.values(dailyMap).filter((v) => Number(v) > 0).length,
    [dailyMap]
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
            Learning Progress
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
            Genuine local tracking distinguishing mastered topics, recent unique workspaces, and total daily activity sessions.
          </p>
        </div>

        {/* Reset actions */}
        <div>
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Completed Milestones
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900">
            {completedEntries.length}
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            {completedEntries.length === 0
              ? 'No topics marked completed yet. Initial mastery is strictly zero.'
              : 'Topics & stages explicitly marked completed by you.'}
          </p>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Total Learning Sessions
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-emerald-400 light:text-emerald-700">
            {totalHeatmapSessions}
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Across {activeDaysCount} active day{activeDaysCount === 1 ? '' : 's'} (matches heatmap total).
          </p>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Recent Unique Topics
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-cyan-400 light:text-cyan-700">
            {activity.length}
            <span className="text-xs font-normal text-[#8B949E] light:text-slate-600"> / 10 max</span>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            Deduplicated list of your 10 most recently studied algorithms.
          </p>
        </div>
      </div>

      {/* Compact Contribution Heatmap + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Daily Activity Heatmap
          </div>
          <ActivityHeatmap dailyMap={dailyMap} />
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
