import { useEffect, useState } from 'react';
import { HardDrive, Trash2, X } from 'lucide-react';
import { formatBytes, getStorageInventory } from '../../offline/storageInventory.js';
import { clearAllVersionHistory } from '../../codestudio/versionHistory.js';
import { clearBenchmarkHistory } from '../../benchmark/benchmarkHistory.js';
import { clearAnalyticsEvents } from '../../analytics/analyticsStorage.js';
import { clearAllRecoverySnapshots } from '../../offline/projectRecovery.js';

export function StorageManagementModal({
  isOpen,
  onClose,
  runtimeStates = {},
  onRemoveRuntime,
}) {
  const [inventory, setInventory] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const refresh = () => {
    getStorageInventory({ runtimeStates }).then(setInventory).catch(() => {});
  };

  useEffect(() => {
    if (isOpen) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, runtimeStates]);

  if (!isOpen) return null;

  const rows = inventory
    ? [
        {
          id: 'projects',
          label: 'User Projects & Test Cases',
          bytes: inventory.managed.projectsBytes,
          note: 'Preserved when clearing caches or analytics.',
          clearable: false,
        },
        {
          id: 'runtimes',
          label: 'Cached Compiler Toolchains (IndexedDB)',
          bytes: inventory.managed.runtimeCachedBytes,
          note: 'C99/C++17 Clang & Java TeaVM binaries.',
          clearable: Boolean(onRemoveRuntime),
          onClear: async () => {
            await onRemoveRuntime?.('clang-wasi');
            await onRemoveRuntime?.('java-teavm');
          },
        },
        {
          id: 'history',
          label: 'Local Version History',
          bytes: inventory.managed.versionHistoryBytes,
          note: 'Bounded project checkpoints.',
          clearable: true,
          onClear: () => clearAllVersionHistory(),
        },
        {
          id: 'benchmarks',
          label: 'Saved Benchmark History',
          bytes: inventory.managed.benchmarkHistoryBytes,
          note: 'Local cross-language benchmark runs.',
          clearable: true,
          onClear: () => clearBenchmarkHistory(),
        },
        {
          id: 'analytics',
          label: 'Personal Coding Analytics',
          bytes: inventory.managed.analyticsBytes,
          note: 'Clearing never deletes projects or mastery.',
          clearable: true,
          onClear: () => clearAnalyticsEvents(),
        },
        {
          id: 'recovery',
          label: 'Automatic Recovery Snapshots',
          bytes: inventory.managed.recoverySnapshotsBytes,
          note: 'Crash/tab-close safety snapshots.',
          clearable: true,
          onClear: () => clearAllRecoverySnapshots(),
        },
      ]
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Storage Management Center"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-2xl overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between bg-[#0D1117] light:bg-slate-50">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
              Local Storage Management Center
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Storage Management"
            className="p-1 rounded text-[#8B949E] hover:text-[#E6EDF3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {inventory?.browserEstimate && (
            <div className="p-2.5 rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-between">
              <span className="text-[#8B949E]">Estimated Browser Origin Usage</span>
              <span className="font-mono font-semibold">
                {formatBytes(inventory.browserEstimate.usageBytes)} / {formatBytes(inventory.browserEstimate.quotaBytes)}
              </span>
            </div>
          )}

          <div className="space-y-2">
            {rows.map((row) => (
              <div
                key={row.id}
                className="p-2.5 rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold text-[#E6EDF3] light:text-slate-900">{row.label}</div>
                  <div className="text-[11px] text-[#8B949E]">{row.note}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[#E6EDF3] light:text-slate-900">{formatBytes(row.bytes)}</span>
                  {row.clearable && (
                    confirmTarget === row.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await row.onClear?.();
                            setConfirmTarget(null);
                            refresh();
                          }}
                          className="px-2 py-0.5 rounded bg-rose-600 text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(null)}
                          className="px-2 py-0.5 rounded border border-[#30363D]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(row.id)}
                        aria-label={`Clear ${row.label}`}
                        className="p-1 rounded text-[#8B949E] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
