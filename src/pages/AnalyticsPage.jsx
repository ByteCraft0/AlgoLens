import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Download,
  Flame,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ANALYTICS_EVENT_TYPES,
  clearAnalyticsEvents,
  exportAnalyticsJson,
  getAnalyticsPrefs,
  listAnalyticsEvents,
  saveAnalyticsPrefs,
} from '../analytics/analyticsStorage.js';
import {
  buildActivityHeatmap,
  computeAnalyticsSummary,
  computeErrorInsights,
  computeLanguageDistribution,
  computeStreaks,
  filterEventsByRange,
} from '../analytics/analyticsAggregator.js';
import { getStoredProgress } from '../services/storageService.js';

const HEATMAP_COLORS = [
  'bg-[#161B22] light:bg-slate-200 border-[#30363D] light:border-slate-300',
  'bg-emerald-900/70 light:bg-emerald-200 border-emerald-700/50',
  'bg-emerald-700/80 light:bg-emerald-400 border-emerald-500/60',
  'bg-emerald-500 light:bg-emerald-500 border-emerald-400',
  'bg-emerald-400 light:bg-emerald-600 border-emerald-300',
];

export default function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [prefs, setPrefs] = useState(() => getAnalyticsPrefs());
  const [events, setEvents] = useState(() => listAnalyticsEvents());
  const [selectedDate, setSelectedDate] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredEvents = useMemo(() => filterEventsByRange(events, range), [events, range]);
  const summary = useMemo(() => computeAnalyticsSummary(filteredEvents), [filteredEvents]);
  const langDist = useMemo(() => computeLanguageDistribution(filteredEvents), [filteredEvents]);
  const errorInsights = useMemo(() => computeErrorInsights(filteredEvents), [filteredEvents]);
  const heatmap = useMemo(() => buildActivityHeatmap(events, 112), [events]);
  const streaks = useMemo(() => computeStreaks(events), [events]);

  const masteryProgress = useMemo(() => {
    const prog = getStoredProgress();
    const topics = prog?.topics && typeof prog.topics === 'object' ? Object.values(prog.topics) : [];
    const completed = topics.filter((t) => t?.completed || (t?.masteryScore || 0) >= 80).length;
    return { totalTopics: topics.length, masteredCount: completed };
  }, []);

  const selectedDayEvents = useMemo(() => {
    if (!selectedDate) return [];
    return events.filter((e) => e.timestamp?.startsWith(selectedDate));
  }, [events, selectedDate]);

  const handleToggleEnabled = () => {
    setPrefs(saveAnalyticsPrefs({ enabled: !prefs.enabled }));
  };

  const handleToggleHideStreaks = () => {
    setPrefs(saveAnalyticsPrefs({ hideStreaks: !prefs.hideStreaks }));
  };

  const handleClear = () => {
    clearAnalyticsEvents();
    setEvents([]);
    setSelectedDate(null);
    setConfirmClear(false);
  };

  const handleExport = () => {
    const json = exportAnalyticsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'algolens-personal-analytics.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#E6EDF3] light:text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <span>Personal Coding Analytics</span>
          </h1>
          <p className="text-[#8B949E]">
            Private, account-scoped activity metrics stored locally on this device. No source code or credentials are recorded.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {['7d', '30d', '90d', 'all'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 rounded-lg border font-medium ${
                range === r
                  ? 'bg-cyan-600 text-white border-cyan-500'
                  : 'bg-[#161B22] light:bg-white border-[#30363D] light:border-slate-300 text-[#8B949E]'
              }`}
            >
              {r === 'all' ? 'All Retained' : `Last ${r.replace('d', ' Days')}`}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white">
          <div className="text-[#8B949E]">Programs Executed</div>
          <div className="text-xl font-bold font-mono text-[#E6EDF3] light:text-slate-900 mt-1">
            {summary.programsExecuted}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white">
          <div className="text-[#8B949E]">Successful Runs</div>
          <div className="text-xl font-bold font-mono text-emerald-400 light:text-emerald-700 mt-1">
            {summary.successfulExecutions}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white">
          <div className="text-[#8B949E]">Submissions</div>
          <div className="text-xl font-bold font-mono text-cyan-400 light:text-cyan-700 mt-1">
            {summary.submissionsCompleted}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white">
          <div className="text-[#8B949E]">Benchmarks Run</div>
          <div className="text-xl font-bold font-mono text-amber-400 light:text-amber-700 mt-1">
            {summary.benchmarksCompleted}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white">
          <div className="text-[#8B949E]">Mastered Topics</div>
          <div className="text-xl font-bold font-mono text-sky-400 light:text-sky-700 mt-1">
            {masteryProgress.masteredCount}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {events.length === 0 ? (
        <div className="p-6 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white text-center space-y-2">
          <Activity className="w-6 h-6 text-[#8B949E] mx-auto" />
          <div className="font-semibold text-[#E6EDF3] light:text-slate-900">No Coding Activity Recorded Yet</div>
          <p className="text-[#8B949E]">
            Run programs in Developer Studio, evaluate test submissions, or run benchmarks to see genuine local analytics here.
          </p>
        </div>
      ) : null}

      {/* Streaks + Activity Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {!prefs.hideStreaks && (
          <div className="lg:col-span-4 p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-3">
            <div className="flex items-center gap-2 font-semibold text-[#E6EDF3] light:text-slate-900">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Learning Consistency</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-2.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200">
                <div className="text-[#8B949E]">Current Streak</div>
                <div className="text-lg font-bold font-mono">{streaks.currentStreak} days</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200">
                <div className="text-[#8B949E]">Longest Streak</div>
                <div className="text-lg font-bold font-mono">{streaks.longestStreak} days</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200">
                <div className="text-[#8B949E]">Active Days</div>
                <div className="text-lg font-bold font-mono">{streaks.activeDays}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200">
                <div className="text-[#8B949E]">7-Day Consistency</div>
                <div className="text-lg font-bold font-mono">{streaks.weeklyConsistency}%</div>
              </div>
            </div>
          </div>
        )}

        <div
          className={`${
            prefs.hideStreaks ? 'lg:col-span-12' : 'lg:col-span-8'
          } p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-3`}
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#E6EDF3] light:text-slate-900">
              16-Week Activity Heatmap
            </span>
            {selectedDate && (
              <span className="text-[#8B949E] font-mono">
                {selectedDate}: {selectedDayEvents.length} event{selectedDayEvents.length === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1">
            {heatmap.map((cell) => (
              <button
                key={cell.date}
                type="button"
                title={`${cell.date}: ${cell.count} activities`}
                aria-label={`${cell.date}: ${cell.count} activities`}
                onClick={() => setSelectedDate(cell.date)}
                className={`w-3.5 h-3.5 rounded-xs border ${HEATMAP_COLORS[cell.level]} ${
                  selectedDate === cell.date ? 'ring-1 ring-cyan-400' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Language Usage + Error Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-2.5">
          <h2 className="font-semibold text-[#E6EDF3] light:text-slate-900">
            Language Execution Distribution
          </h2>
          <div className="space-y-2 font-mono text-[11px]">
            {langDist.map((row) => (
              <div
                key={row.languageId}
                className="p-2 rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-between"
              >
                <span className="font-semibold">{row.languageId}</span>
                <span className="text-[#8B949E]">
                  Runs: {row.executions} • OK: {row.successes} • Compile Err: {row.compileErrors}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-2.5">
          <h2 className="font-semibold text-[#E6EDF3] light:text-slate-900">
            Recurring Error Insights (Normalized)
          </h2>
          {errorInsights.length === 0 ? (
            <div className="p-3 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 light:text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>No recurring error patterns in the selected window.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {errorInsights.map((ins) => (
                <div
                  key={ins.category}
                  className="p-2.5 rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="font-mono text-amber-300 light:text-amber-700">{ins.category}</span>
                    <span>{ins.count}x</span>
                  </div>
                  <p className="text-[#8B949E]">{ins.guidance}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Privacy Controls */}
      <div className="p-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-3">
        <div className="flex items-center gap-2 font-semibold text-[#E6EDF3] light:text-slate-900">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Analytics Privacy &amp; Data Controls</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={prefs.enabled} onChange={handleToggleEnabled} />
            <span>Enable local coding analytics</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={prefs.hideStreaks} onChange={handleToggleHideStreaks} />
            <span>Hide learning streaks</span>
          </label>
          <button
            type="button"
            onClick={handleExport}
            className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 hover:border-cyan-500/60 flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Analytics JSON</span>
          </button>
          {confirmClear ? (
            <div className="flex items-center gap-2">
              <span className="text-rose-300">Clear analytics only (projects &amp; mastery preserved)?</span>
              <button
                type="button"
                onClick={handleClear}
                className="px-2 py-1 rounded bg-rose-600 text-white"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1 rounded border border-[#30363D]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-2.5 py-1 rounded border border-rose-500/40 text-rose-300 light:text-rose-700 hover:bg-rose-500/10 flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Analytics History</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export { ANALYTICS_EVENT_TYPES };
