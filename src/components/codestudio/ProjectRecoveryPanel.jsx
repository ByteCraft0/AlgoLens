import { useState } from 'react';
import {
  ShieldCheck,
  Download,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

export function ProjectRecoveryPanel({
  snapshots = [],
  onRecover,
  onExport,
  onDiscard,
  onClose,
}) {
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState(null);

  if (snapshots.length === 0) return null;

  function perform(action, snapshot) {
    try {
      const result = action(snapshot);

      if (result?.ok !== true) {
        setError(
          result?.error || 'Recovery operation failed.'
        );
        return;
      }

      setError(null);
      setConfirmation(null);
    } catch {
      setError('Recovery operation could not be completed.');
    }
  }

  return (
    <section
      aria-label="Project Recovery"
      data-testid="project-recovery-panel"
      className="shrink-0 max-h-64 overflow-auto border-b border-amber-500/40 bg-[#161B22] light:bg-amber-50 px-3 py-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <ShieldCheck className="w-5 h-5 shrink-0 text-amber-400" />

          <div>
            <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
              Unsaved work detected
            </h2>

            <p className="text-xs text-[#8B949E] light:text-slate-600">
              Recover your work as a separate project without
              overwriting the original.
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close Recovery Panel"
          onClick={onClose}
          className="p-1 text-[#8B949E] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="my-2 rounded border border-rose-500/40 bg-rose-500/10 p-2 text-xs text-rose-300 light:text-rose-700"
        >
          {error}
        </p>
      )}

      <div className="mt-3 space-y-2">
        {snapshots.map(snapshot => {
          const confirming =
            confirmation === snapshot.projectId;

          return (
            <article
              key={snapshot.projectId}
              className="rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-white p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
                    {snapshot.name || 'Recovered Project'}
                  </h3>

                  <p className="mt-1 text-[11px] text-[#8B949E]">
                    {snapshot.files.length} files
                    {' · '}
                    {snapshot.testCases?.length || 0} test cases
                    {' · '}
                    {new Date(snapshot.snapshotAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => perform(onRecover, snapshot)}
                    className="flex items-center gap-1 rounded bg-cyan-700 hover:bg-cyan-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Recover as Copy
                  </button>

                  <button
                    type="button"
                    onClick={() => perform(onExport, snapshot)}
                    className="flex items-center gap-1 rounded border border-[#30363D] light:border-slate-300 px-2.5 py-1.5 text-xs text-[#E6EDF3] light:text-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Snapshot
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirming) {
                        perform(onDiscard, snapshot);
                      } else {
                        setConfirmation(snapshot.projectId);
                        setError(null);
                      }
                    }}
                    className="flex items-center gap-1 rounded px-2 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />

                    {confirming
                      ? 'Confirm Discard'
                      : 'Discard'}
                  </button>

                  {confirming && (
                    <button
                      type="button"
                      onClick={() => setConfirmation(null)}
                      className="px-2 py-1.5 text-xs text-[#8B949E]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              {confirming && (
                <p className="mt-2 text-xs text-amber-400 light:text-amber-700">
                  Discarding permanently removes this recovery
                  snapshot, but does not delete your saved project.
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}