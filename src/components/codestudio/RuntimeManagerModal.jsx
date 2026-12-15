import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  RefreshCw,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { RUNTIME_MANIFEST } from '../../execution/runtimes/runtimeManifest.js';
import { RUNTIME_LIFECYCLE } from '../../execution/runtimes/runtimeManager.js';

function formatBytes(bytes) {
  if (typeof bytes !== 'number' || bytes <= 0) return 'Built-in';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getStatusBadge(state) {
  const status = state?.status || RUNTIME_LIFECYCLE.NOT_INSTALLED;
  switch (status) {
    case RUNTIME_LIFECYCLE.READY:
    case RUNTIME_LIFECYCLE.COMPLETED:
      return {
        label: state?.offlineReady
          ? state?.environmentInitialized
            ? 'Offline ready (Initialized)'
            : 'Offline ready'
          : state?.assetsCached
            ? 'Cached'
            : 'Ready',
        className: 'bg-emerald-500/15 text-emerald-300 light:text-emerald-800 border-emerald-500/30',
      };
    case RUNTIME_LIFECYCLE.DOWNLOADING:
      return {
        label: `Downloading (${state?.progress || 0}%)`,
        className: 'bg-cyan-500/15 text-cyan-300 light:text-cyan-800 border-cyan-500/30',
      };
    case RUNTIME_LIFECYCLE.VERIFYING:
      return {
        label: 'Verifying SHA-256',
        className: 'bg-indigo-500/15 text-indigo-300 light:text-indigo-800 border-indigo-500/30',
      };
    case RUNTIME_LIFECYCLE.INITIALIZING:
    case RUNTIME_LIFECYCLE.CHECKING:
      return {
        label: 'Initializing',
        className: 'bg-cyan-500/15 text-cyan-300 light:text-cyan-800 border-cyan-500/30',
      };
    case RUNTIME_LIFECYCLE.CANCELLING:
      return {
        label: 'Cancelling',
        className: 'bg-amber-500/15 text-amber-300 light:text-amber-800 border-amber-500/30',
      };
    case RUNTIME_LIFECYCLE.UNAVAILABLE:
      return {
        label: 'Unsupported browser',
        className: 'bg-amber-500/15 text-amber-300 light:text-amber-800 border-amber-500/30',
      };
    case RUNTIME_LIFECYCLE.FAILED:
      return {
        label: 'Installation failed',
        className: 'bg-rose-500/15 text-rose-300 light:text-rose-800 border-rose-500/30',
      };
    default:
      if (state?.error && String(state.error).toLowerCase().includes('cancelled')) {
        return {
          label: 'Cancelled',
          className: 'bg-amber-500/15 text-amber-300 light:text-amber-800 border-amber-500/30',
        };
      }
      return {
        label: 'Not installed',
        className: 'bg-[#212830] light:bg-slate-100 text-[#8B949E] light:text-slate-700 border-[#30363D] light:border-slate-300',
      };
  }
}

export function RuntimeManagerModal({
  open,
  onClose,
  runtimeStates = {},
  onInstall,
  onCancelInstall,
  onRemove,
  onRefresh,
  highlightRuntimeId = null,
}) {
  const [pendingActions, setPendingActions] = useState({});
  const [actionError, setActionError] = useState('');

  const pendingRef = useRef(new Map());
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function runAction(id, action, callback) {
    if (
      typeof callback !== 'function' ||
      pendingRef.current.has(id)
    ) return;

    const owner = {};

    pendingRef.current.set(id, owner);

    setPendingActions(previous => ({
      ...previous,
      [id]: action,
    }));

    setActionError('');

    try {
      const result = await callback(id);

      if (
        result === false ||
        result?.ok === false
      ) {
        throw new Error(
          'The runtime operation could not be completed.'
        );
      }
    } catch (error) {
      if (mountedRef.current) {
        setActionError(
          typeof error?.message === 'string'
            ? error.message.slice(0, 300)
            : 'Runtime operation failed.'
        );
      }
    } finally {
      if (pendingRef.current.get(id) === owner) {
        pendingRef.current.delete(id);

        if (mountedRef.current) {
          setPendingActions(previous => {
            const next = { ...previous };
            delete next[id];
            return next;
          });
        }
      }
    }
  }

  async function cancelInstall(id) {
    try {
      await onCancelInstall?.(id);
    } catch (error) {
      if (mountedRef.current) {
        setActionError(
          typeof error?.message === 'string'
            ? error.message.slice(0, 300)
            : 'Unable to cancel runtime installation.'
        );
      }
    }
  }

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const manifests = Object.values(RUNTIME_MANIFEST);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="runtime-manager-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-2xl text-xs">
        <header className="px-5 py-3.5 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400 light:text-cyan-700" aria-hidden="true" />
            <div>
              <h2 id="runtime-manager-title" className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">
                Local Runtime Manager
              </h2>
              <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                Compile and execute code directly inside your browser. Source code never leaves your device.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => runAction(
                'refresh',
                'refresh',
                () => onRefresh?.()
              )}
              disabled={Boolean(pendingActions.refresh)}
              aria-label="Refresh runtime status"
              className="p-1.5 rounded-lg border border-[#30363D] light:border-slate-300 hover:bg-[#212830] light:hover:bg-slate-100 text-[#8B949E]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Runtime Manager"
              className="p-1.5 rounded-lg hover:bg-[#212830] light:hover:bg-slate-100 text-[#8B949E]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="p-5 overflow-y-auto space-y-3">
          {actionError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 light:text-rose-800"
            >
              {actionError}
            </div>
          )}
          {manifests.map((manifest) => {
            const state = runtimeStates[manifest.id] || {};
            const badge = getStatusBadge(state);
            const isBusy =
              state.status === RUNTIME_LIFECYCLE.DOWNLOADING ||
              state.status === RUNTIME_LIFECYCLE.VERIFYING ||
              state.status === RUNTIME_LIFECYCLE.INITIALIZING ||
              state.status === RUNTIME_LIFECYCLE.CHECKING;
            const actionPending =
              Boolean(pendingActions[manifest.id]);

            const runtimeInUse =
              state.status === RUNTIME_LIFECYCLE.COMPILING ||
              state.status === RUNTIME_LIFECYCLE.EXECUTING ||
              state.status === RUNTIME_LIFECYCLE.CANCELLING;

            const isReady =
              state.status === RUNTIME_LIFECYCLE.READY ||
              state.status === RUNTIME_LIFECYCLE.COMPLETED;
            const isUnavailable = state.status === RUNTIME_LIFECYCLE.UNAVAILABLE;
            const isHighlighted = highlightRuntimeId === manifest.id;

            return (
              <section
                key={manifest.id}
                data-testid={`runtime-card-${manifest.id}`}
                className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                  isHighlighted
                    ? 'border-cyan-500 bg-cyan-500/5 light:bg-cyan-50/40'
                    : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900">
                        {manifest.name}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                      {state.offlineReady && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 light:text-emerald-700 font-medium">
                          <WifiOff className="w-3 h-3" aria-hidden="true" />
                          Offline ready
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                      Languages: <strong className="text-[#E6EDF3] light:text-slate-900">{manifest.languageIds.join(', ').toUpperCase()}</strong>
                      {' · '}Standard: {manifest.standard}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!manifest.bundled && manifest.assets.length > 0 && (
                      <>
                        {isBusy ? (
                          <button
                            type="button"
                            onClick={() => cancelInstall(manifest.id)}
                            className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300 light:text-amber-800 font-semibold hover:bg-amber-500/25"
                          >
                            Cancel
                          </button>
                        ) : !isReady && !isUnavailable ? (
                          <button
                            type="button"
                            onClick={() => runAction(
                              manifest.id,
                              'install',
                              onInstall
                            )}
                            disabled={actionPending || runtimeInUse}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#123A70] hover:bg-[#194c91] text-white font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{state.status === RUNTIME_LIFECYCLE.FAILED ? 'Retry Install' : 'Install'}</span>
                          </button>
                        ) : null}

                        {(isReady || (state.cachedBytes || 0) > 0) && !isBusy && (
                          <button
                            type="button"
                            onClick={() => runAction(
                              manifest.id,
                              'remove',
                              onRemove
                            )}
                            disabled={actionPending || runtimeInUse}
                            aria-label={`Remove cached ${manifest.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#30363D] light:border-slate-300 hover:border-rose-500/50 text-[#8B949E] hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-[#8B949E] light:text-slate-600 pt-1">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">Compiler</span>
                    <span className="font-mono text-[#E6EDF3] light:text-slate-900">{manifest.compilerVersion}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">Runtime</span>
                    <span className="font-mono text-[#E6EDF3] light:text-slate-900">{manifest.runtimeVersion}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">Download Size</span>
                    <span className="font-mono text-[#E6EDF3] light:text-slate-900">{formatBytes(manifest.totalBytes)}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">Cache Status</span>
                    <span className="font-mono text-[#E6EDF3] light:text-slate-900 inline-flex items-center gap-1">
                      <HardDrive className="w-3 h-3 opacity-70" aria-hidden="true" />
                      {manifest.bundled
                        ? 'Built-in'
                        : state.assetsCached
                          ? `Verified (${formatBytes(state.cachedBytes || 0)})`
                          : (state.cachedBytes || 0) > 0
                            ? `Partial (${formatBytes(state.cachedBytes)})`
                            : 'Not cached'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">Initialization</span>
                    <span className="font-mono text-[#E6EDF3] light:text-slate-900">
                      {manifest.bundled
                        ? 'Ready'
                        : state.environmentInitialized
                          ? 'Worker initialized'
                          : isReady
                            ? 'On first run'
                            : isBusy
                              ? 'In progress'
                              : 'Not initialized'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">License</span>
                    <span className="text-[#E6EDF3] light:text-slate-900 truncate block" title={manifest.license}>
                      {manifest.license.split('(')[0].trim()}
                    </span>
                  </div>
                </div>

                {isBusy && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-cyan-300 light:text-cyan-700">
                      <span>{state.detail || 'Preparing runtime...'}</span>
                      <span className="font-mono">{state.progress || 0}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`${manifest.name} installation progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={state.progress || 0}
                      className="h-1.5 w-full rounded-full bg-[#212830] light:bg-slate-200 overflow-hidden"
                    >
                      <div
                        className="h-full bg-cyan-500 transition-all duration-200"
                        style={{ width: `${Math.max(4, state.progress || 0)}%` }}
                      />
                    </div>
                  </div>
                )}

                {state.error && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-[11px] text-rose-300 light:text-rose-800">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{state.error}</span>
                  </div>
                )}

                {state.lastVerifiedVersion && isReady && !manifest.bundled && (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 light:text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>SHA-256 verified ({state.lastVerifiedVersion})</span>
                  </div>
                )}

                {manifest.limitations?.length > 0 && (
                  <ul className="text-[11px] text-[#8B949E] light:text-slate-600 list-disc pl-4 space-y-0.5">
                    {manifest.limitations.map((lim, i) => (
                      <li key={i}>{lim}</li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        <footer className="px-5 py-3 border-t border-[#30363D] light:border-slate-200 flex items-center justify-between text-[11px] text-[#8B949E] light:text-slate-600">
          <span>Removing cached runtimes never deletes your Developer Studio projects.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-medium hover:bg-[#212830] light:hover:bg-slate-100"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
