import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useOptionalTheme } from '../../context/ThemeContext.jsx';
import { loadTurnstileApi } from '../../auth/turnstileLoader.js';

function sanitizeTurnstileAction(action) {
  const cleaned = String(action || 'auth')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 32);
  return cleaned || 'auth';
}

/**
 * Lightweight, explicit-rendering Cloudflare Turnstile widget integrated with
 * AlgoLens Developer Dark / Clean Light themes and zero layout shift.
 */
export function TurnstileWidget({
  siteKey,
  action = 'auth',
  onTokenChange,
  onStatusChange,
  resetSignal = 0,
  disabled = false,
  compact = false,
}) {
  const themeCtx = useOptionalTheme();
  const resolvedTheme = themeCtx?.effectiveTheme === 'light' ? 'light' : 'dark';

  const containerRef = useRef(null);
  const apiRef = useRef(null);
  const widgetIdRef = useRef(null);
  const mountedRef = useRef(true);
  const onTokenRef = useRef(onTokenChange);
  const onStatusRef = useRef(onStatusChange);
  const lastResetSignalRef = useRef(resetSignal);

  onTokenRef.current = onTokenChange;
  onStatusRef.current = onStatusChange;

  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'verified' | 'expired' | 'error' | 'load_error'
  const statusRef = useRef('loading');
  const [message, setMessage] = useState(null);
  const [mountSeq, setMountSeq] = useState(0);

  const publishStatus = useCallback((nextStatus) => {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
    onStatusRef.current?.(nextStatus);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!siteKey) {
      onTokenRef.current?.(null);
      publishStatus('error');
      setMessage('Security verification key is unavailable.');
      return undefined;
    }

    let cancelled = false;
    const containerEl = containerRef.current;
    onTokenRef.current?.(null);
    publishStatus('loading');
    setMessage(null);

    const safeAction = sanitizeTurnstileAction(action);

    loadTurnstileApi()
      .then((api) => {
        if (cancelled || !mountedRef.current || !containerEl) return;
        apiRef.current = api;

        // Ensure clean container before explicit render
        containerEl.innerHTML = '';

        const id = api.render(containerEl, {
          sitekey: siteKey,
          theme: resolvedTheme,
          size: 'flexible',
          action: safeAction,
          retry: 'auto',
          'refresh-expired': 'manual',
          callback: (token) => {
            if (!mountedRef.current || cancelled) return;
            const cleanToken = typeof token === 'string' ? token.trim() : '';
            if (!cleanToken) {
              onTokenRef.current?.(null);
              publishStatus('error');
              setMessage('Security verification returned an empty token. Retry below.');
              return;
            }
            onTokenRef.current?.(cleanToken);
            publishStatus('verified');
            setMessage(null);
          },
          'expired-callback': () => {
            if (!mountedRef.current || cancelled) return;
            onTokenRef.current?.(null);
            publishStatus('expired');
            setMessage('Security check expired. Refresh the check before submitting.');
          },
          'timeout-callback': () => {
            if (!mountedRef.current || cancelled) return;
            onTokenRef.current?.(null);
            publishStatus('expired');
            setMessage('Security check timed out. Retry the verification below.');
          },
          'error-callback': () => {
            if (!mountedRef.current || cancelled) return;
            onTokenRef.current?.(null);
            publishStatus('error');
            setMessage('Security verification could not complete. Retry below.');
            return true;
          },
          'unsupported-callback': () => {
            if (!mountedRef.current || cancelled) return;
            onTokenRef.current?.(null);
            publishStatus('error');
            setMessage('Your browser could not run the security check. Update your browser and try again.');
          },
        });

        widgetIdRef.current = id;
        if (mountedRef.current && !cancelled) {
          if (
            statusRef.current !== 'verified' &&
            statusRef.current !== 'error' &&
            statusRef.current !== 'expired'
          ) {
            publishStatus('ready');
          }
        }
      })
      .catch((err) => {
        if (cancelled || !mountedRef.current) return;
        onTokenRef.current?.(null);
        publishStatus('load_error');
        setMessage(
          err instanceof Error && err.message
            ? err.message
            : 'Unable to load security verification widget.'
        );
      });

    return () => {
      cancelled = true;
      const widgetId = widgetIdRef.current;
      const api = apiRef.current;
      widgetIdRef.current = null;
      if (widgetId !== null && widgetId !== undefined && api && typeof api.remove === 'function') {
        try {
          api.remove(widgetId);
        } catch {
          // Ignore teardown errors on already-detached DOM
        }
      }
      if (containerEl) {
        containerEl.innerHTML = '';
      }
    };
  }, [siteKey, resolvedTheme, action, mountSeq, publishStatus]);

  // Reset single-use token whenever parent increments resetSignal
  useEffect(() => {
    if (resetSignal === lastResetSignalRef.current) return;
    lastResetSignalRef.current = resetSignal;
    onTokenRef.current?.(null);

    const api = apiRef.current;
    const widgetId = widgetIdRef.current;
    if (api && widgetId !== null && widgetId !== undefined && typeof api.reset === 'function') {
      try {
        api.reset(widgetId);
        publishStatus('ready');
        setMessage(null);
      } catch {
        setMountSeq((s) => s + 1);
      }
    }
  }, [resetSignal, publishStatus]);

  const handleManualRetry = () => {
    if (disabled) return;
    onTokenRef.current?.(null);
    const api = apiRef.current;
    const widgetId = widgetIdRef.current;
    if (status !== 'load_error' && api && widgetId !== null && widgetId !== undefined && typeof api.reset === 'function') {
      try {
        api.reset(widgetId);
        publishStatus('ready');
        setMessage(null);
        return;
      } catch {
        // Fall through to full remount
      }
    }
    setMountSeq((s) => s + 1);
  };

  return (
    <div
      data-testid="turnstile-widget-card"
      className={`rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 font-medium text-[#E6EDF3] light:text-slate-800">
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700 shrink-0" />
          <span>Security verification</span>
        </div>

        <span
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1 font-mono text-[10px] ${
            status === 'verified'
              ? 'text-emerald-400 light:text-emerald-700'
              : status === 'error' || status === 'load_error' || status === 'expired'
                ? 'text-amber-300 light:text-amber-800'
                : 'text-[#8B949E] light:text-slate-600'
          }`}
        >
          {status === 'loading' && (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Loading check...</span>
            </>
          )}
          {status === 'ready' && <span>Complete check below</span>}
          {status === 'verified' && (
            <>
              <CheckCircle2 className="w-3 h-3" />
              <span>Verified</span>
            </>
          )}
          {status === 'expired' && <span>Expired</span>}
          {(status === 'error' || status === 'load_error') && <span>Retry needed</span>}
        </span>
      </div>

      {/* Reserved minimum height prevents layout shift when Cloudflare Turnstile iframe mounts */}
      <div className="min-h-[66px] w-full flex items-center justify-start overflow-x-auto">
        <div
          ref={containerRef}
          data-testid="turnstile-widget-container"
          aria-label="Cloudflare Turnstile security challenge"
          className="w-full min-h-[65px]"
        />
      </div>

      {message && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-amber-500/10 border border-amber-500/30 px-2.5 py-2 text-[11px] text-amber-200 light:text-amber-900"
        >
          <div className="flex items-start gap-1.5 flex-1 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400 light:text-amber-700" />
            <span>{message}</span>
          </div>
          <button
            type="button"
            onClick={handleManualRetry}
            disabled={disabled}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-400/40 text-[11px] font-semibold hover:bg-amber-500/15 disabled:opacity-50"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}
    </div>
  );
}
