import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';

/**
 * Compact inline save status chip for Developer Studio top bar & status bar.
 * Distinguishes manual save, autosave, unsaved changes, saving, and error states.
 */
export function SaveStatusIndicator({
  state = 'saved', // 'saved' | 'autosaved' | 'saving' | 'unsaved' | 'error'
  lastSavedAt = null,
  errorMessage = '',
  compact = false,
}) {
  const formatTimeLabel = () => {
    if (!lastSavedAt) return '';
    const diffMs = Date.now() - lastSavedAt;
    if (diffMs < 15000) return 'just now';
    try {
      return new Date(lastSavedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'just now';
    }
  };

  const timeLabel = formatTimeLabel();

  if (state === 'error') {
    return (
      <span
        role="status"
        data-testid="studio-save-chip"
        data-save-state="error"
        title={errorMessage || 'Save failed'}
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-rose-500/40 bg-rose-500/15 text-rose-300 light:text-rose-800 text-[11px] font-medium"
      >
        <AlertCircle className="w-3 h-3 shrink-0" />
        <span>Save failed</span>
      </span>
    );
  }

  if (state === 'saving') {
    return (
      <span
        role="status"
        data-testid="studio-save-chip"
        data-save-state="saving"
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-cyan-500/35 bg-cyan-500/10 text-cyan-300 light:text-cyan-800 text-[11px] font-medium"
      >
        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
        <span>Saving...</span>
      </span>
    );
  }

  if (state === 'unsaved') {
    return (
      <span
        role="status"
        data-testid="studio-save-chip"
        data-save-state="unsaved"
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-300 light:text-amber-800 text-[11px] font-medium"
      >
        <Clock className="w-3 h-3 shrink-0" />
        <span>Unsaved changes</span>
      </span>
    );
  }

  const label = state === 'autosaved' ? 'Autosaved' : 'Saved';
  return (
    <span
      role="status"
      data-testid="studio-save-chip"
      data-save-state={state}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 light:text-emerald-800 text-[11px] font-medium"
    >
      <CheckCircle2 className="w-3 h-3 shrink-0" />
      <span>{label}</span>
      {!compact && timeLabel && (
        <span className="text-[10px] opacity-80 font-mono hidden sm:inline">
          · {timeLabel}
        </span>
      )}
    </span>
  );
}

/**
 * Non-blocking, subtle toast confirmation for manual save or save failure.
 */
export function SaveConfirmationToast({ toast, reducedMotion = false, onDismiss }) {
  if (!toast) return null;

  const isError = toast.kind === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="studio-save-toast"
      className={[
        'fixed bottom-9 right-4 z-40 max-w-xs rounded-lg border px-3 py-2 shadow-lg backdrop-blur-sm flex items-center gap-2 text-xs',
        isError
          ? 'border-rose-500/50 bg-[#1B1216]/95 light:bg-rose-50 text-rose-200 light:text-rose-900'
          : 'border-emerald-500/40 bg-[#111C18]/95 light:bg-emerald-50 text-emerald-200 light:text-emerald-900',
        reducedMotion ? '' : 'algolens-panel-in',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-rose-400 light:text-rose-600 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 light:text-emerald-600 shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <div className="font-semibold truncate">{toast.title}</div>
        {toast.subtitle && (
          <div className="text-[10px] opacity-80 truncate">{toast.subtitle}</div>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss save notification"
          className="text-[10px] opacity-70 hover:opacity-100 px-1"
        >
          ×
        </button>
      )}
    </div>
  );
}
