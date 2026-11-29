import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  RotateCcw,
  Trash2,
  Activity,
} from 'lucide-react';
import {
  getStoredProgress,
  getStoredActivity,
  resetStoredProgress,
  clearStoredActivity,
} from '../services/storageService.js';

export function ProgressPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [activity, setActivity] = useState(getStoredActivity);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setProgress(getStoredProgress());
    setActivity(getStoredActivity());
  }, []);

  const handleResetProgress = () => {
    const updated = resetStoredProgress();
    setProgress(updated);
    setConfirmReset(false);
  };

  const handleClearActivity = () => {
    const updated = clearStoredActivity();
    setActivity(updated);
  };

  const topicsMap = progress.topics || {};
  const completedEntries = Object.entries(topicsMap).filter(
    ([_, val]) => val.status === 'completed'
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#30363D] pb-5 gap-4">
        <div>
          <div className="flex items-center space-x-2 text-emerald-400 text-xs font-mono mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Local Progress Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Learning Progress
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#8B949E]">
            Verified local tracking of completed algorithmic modules and learning activity.
          </p>
        </div>

        {/* Reset actions */}
        <div>
          {confirmReset ? (
            <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-red-400">Reset all progress?</span>
              <button
                type="button"
                onClick={handleResetProgress}
                className="px-2 py-0.5 rounded text-xs bg-red-500 text-white font-medium hover:bg-red-600"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 rounded text-xs text-[#8B949E] hover:text-[#E6EDF3]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs text-[#8B949E] hover:text-[#E6EDF3] bg-[#161B22] border border-[#30363D] hover:border-indigo-500/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Learning Records</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
            Completed Milestones
          </div>
          <div className="text-3xl font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {completedEntries.length}
          </div>
          <p className="text-xs text-[#8B949E]">
            {completedEntries.length === 0
              ? 'No topics marked completed yet. Initial progress is strictly zero.'
              : 'Modules independently mastered and verified.'}
          </p>
        </div>

        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
            Recorded Activities
          </div>
          <div className="text-3xl font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {activity.length}
          </div>
          <p className="text-xs text-[#8B949E]">
            Total interactive visualization sessions recorded in local browser storage.
          </p>
        </div>
      </div>

      {/* Recent Local Activity Log */}
      <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#30363D]/40 pb-3">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              Local Activity Log
            </h2>
          </div>
          {activity.length > 0 && (
            <button
              type="button"
              onClick={handleClearActivity}
              className="text-xs text-[#8B949E] hover:text-red-400 flex items-center space-x-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>

        {activity.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#8B949E]">
            No activity records found. Run the{' '}
            <Link to="/workspace/arrays" className="text-indigo-400 underline">
              Array Engine Demonstration
            </Link>{' '}
            to generate local learning logs.
          </div>
        ) : (
          <div className="space-y-2">
            {activity.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="flex items-center justify-between p-3 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs"
              >
                <div>
                  <div className="font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#8B949E]">{item.category}</div>
                </div>
                <div className="text-[11px] font-mono text-[#8B949E]">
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
