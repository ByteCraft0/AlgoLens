import { useEffect, useState } from 'react';
import { Clock, Download, GitCompare, History, RotateCcw, Trash2, X } from 'lucide-react';

export function VersionHistoryModal({
  isOpen,
  onClose,
  revisions = [],
  activeFile,
  onCreateCheckpoint,
  onRestoreRevision,
  onCompareRevision,
  onDeleteRevision,
  onPruneOld,
  onExportHistory,
}) {
  const [labelInput, setLabelInput] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [operationError, setOperationError] = useState(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState(null);

  useEffect(() => {
    setOperationError(null);
    setConfirmRestoreId(null);
    setSelectedId(null);
  }, [isOpen, activeFile?.id]);

  function acceptResult(result, fallbackError) {
    if (result?.ok === false) {
      setOperationError(result.error || fallbackError);
      return false;
    }

    setOperationError(null);
    return true;
  }

  if (!isOpen) return null;

  const selected = revisions.find((r) => r.id === selectedId) || revisions[0] || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local Version History"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between bg-[#0D1117] light:bg-slate-50">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
              Local Version History — {activeFile?.name || 'Project'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Version History"
            className="p-1 rounded text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 border-b border-[#30363D] light:border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="Checkpoint label (optional)..."
              className="flex-1 px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
            />
            <button
              type="button"
              onClick={() => {
                const result = onCreateCheckpoint(
                  labelInput.trim() || 'Manual Checkpoint'
                );

                if (acceptResult(result, 'Unable to save checkpoint.')) {
                  setLabelInput('');
                }
              }}
              className="px-3 py-1.5 rounded bg-cyan-600 text-white hover:bg-cyan-500 font-medium"
            >
              Save Checkpoint
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportHistory}
              disabled={revisions.length === 0}
              className="px-2.5 py-1.5 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] hover:text-[#E6EDF3] disabled:opacity-40 flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => acceptResult(
                onPruneOld(),
                'Unable to prune version history.'
              )}
              disabled={revisions.length <= 5}
              className="px-2.5 py-1.5 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] hover:text-amber-300 disabled:opacity-40"
            >
              Keep Latest 5
            </button>
          </div>
        </div>

        {operationError && (
          <div
            role="alert"
            className="px-4 py-2 border-b border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700"
          >
            {operationError}
          </div>
        )}

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 border-r border-[#30363D] light:border-slate-200 overflow-y-auto p-2 space-y-1.5">
            {revisions.length === 0 ? (
              <p className="p-3 text-[#8B949E]">
                No revisions saved yet. Create a manual checkpoint or continue editing for automatic debounced checkpoints.
              </p>
            ) : (
              revisions.map((rev) => {
                const isSelected = selected?.id === rev.id;
                return (
                  <div
                    key={rev.id}
                    onClick={() => {
                      setSelectedId(rev.id);
                      setConfirmRestoreId(null);
                      setOperationError(null);
                    }}
                    className={`p-2 rounded border cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#212830] light:bg-cyan-50 border-cyan-500/60'
                        : 'bg-[#0D1117] light:bg-slate-50 border-[#30363D] light:border-slate-200 hover:border-[#3D444D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                        {rev.label}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200 text-[#8B949E]">
                        {rev.kind}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#8B949E]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(rev.createdAt).toLocaleString()}
                      </span>
                      <span>{rev.filename}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="md:col-span-7 flex flex-col min-h-0 bg-[#0D1117] light:bg-slate-50">
            {selected ? (
              <>
                <div className="px-3 py-2 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between gap-2">
                  <span className="font-mono text-[#8B949E]">
                    {selected.filename} • {selected.content.split('\n').length} lines
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onCompareRevision(selected);
                        onClose();
                      }}
                      className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 hover:border-cyan-500/60 flex items-center gap-1"
                    >
                      <GitCompare className="w-3 h-3" />
                      <span>Compare</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        !activeFile ||
                        selected.fileId !== activeFile.id
                      }
                      title={
                        selected.fileId !== activeFile?.id
                          ? 'Select the original file before restoring.'
                          : 'Restore this revision'
                      }
                      onClick={() => {
                        if (confirmRestoreId !== selected.id) {
                          setConfirmRestoreId(selected.id);
                          setOperationError(null);
                          return;
                        }

                        const result = onRestoreRevision(selected);

                        if (acceptResult(
                          result,
                          'Unable to restore revision.'
                        )) {
                          setConfirmRestoreId(null);
                          onClose();
                        }
                      }}
                      className="px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>
                        {confirmRestoreId === selected.id
                          ? 'Confirm Restore'
                          : 'Restore'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const result = onDeleteRevision(selected.id);

                        if (acceptResult(
                          result,
                          'Unable to delete revision.'
                        )) {
                          setConfirmRestoreId(null);
                        }
                      }}
                      className="p-1 rounded text-[#8B949E] hover:text-rose-400"
                      title="Delete revision"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="flex-1 overflow-auto p-3 font-mono text-[11px] text-[#E6EDF3] light:text-slate-800 whitespace-pre">
                  {selected.content}
                </pre>
              </>
            ) : (
              <div className="p-4 text-[#8B949E]">Select a revision to preview its contents.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
