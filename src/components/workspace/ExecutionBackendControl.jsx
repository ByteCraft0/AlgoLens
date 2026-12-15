import { memo, useEffect, useMemo, useState } from 'react';
import { Cpu, CheckCircle2, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { useOptionalSettings } from '../../context/SettingsContext.jsx';
import { isWasmPilotAlgorithm } from '../../algorithms/wasm/registry.js';

const MODES = [
  { id: 'auto', label: 'Auto' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'wasm', label: 'WebAssembly' },
];

export function computePilotJsReference(algorithmId, input) {
  switch (algorithmId) {
    case 'bubble-sort':
    case 'merge-sort': {
      const arr = Array.isArray(input?.array) ? [...input.array] : Array.isArray(input) ? [...input] : [];
      arr.sort((a, b) => a - b);
      return { array: arr };
    }
    case 'move-zeroes': {
      const arr = Array.isArray(input?.array) ? [...input.array] : Array.isArray(input) ? [...input] : [];
      const nonZero = arr.filter((x) => x !== 0);
      while (nonZero.length < arr.length) nonZero.push(0);
      return { array: nonZero };
    }
    case 'linear-search': {
      const arr = Array.isArray(input?.array) ? input.array : [];
      const target = input?.target;
      return { index: arr.indexOf(target) };
    }
    case 'binary-search-iterative': {
      const arr = Array.isArray(input?.array) ? input.array : [];
      const target = input?.target;
      let lo = 0;
      let hi = arr.length - 1;
      while (lo <= hi) {
        const mid = lo + ((hi - lo) >> 1);
        if (arr[mid] === target) return { index: mid };
        if (arr[mid] < target) lo = mid + 1;
        else hi = mid - 1;
      }
      return { index: -1 };
    }
    case 'pair-with-target-sum': {
      const arr = Array.isArray(input?.array) ? input.array : [];
      const target = Number(input?.target ?? 0);
      let l = 0;
      let r = arr.length - 1;
      while (l < r) {
        const sum = arr[l] + arr[r];
        if (sum === target) return { found: true, left: l, right: r };
        if (sum < target) l += 1;
        else r -= 1;
      }
      return { found: false, left: -1, right: -1 };
    }
    case 'maximum-sum-subarray-k': {
      const arr = Array.isArray(input?.array) ? input.array : [];
      const k = Number(input?.k ?? 0);
      if (!Number.isInteger(k) || k < 1 || k > arr.length) return { found: false, start: 0, end: 0, sum: 0 };
      let windowSum = 0;
      for (let i = 0; i < k; i += 1) windowSum += arr[i];
      let bestSum = windowSum;
      let bestStart = 0;
      for (let i = k; i < arr.length; i += 1) {
        windowSum += arr[i] - arr[i - k];
        if (windowSum > bestSum) {
          bestSum = windowSum;
          bestStart = i - k + 1;
        }
      }
      return { found: true, start: bestStart, end: bestStart + k, sum: bestSum };
    }
    case 'sliding-window-maximum': {
      const arr = Array.isArray(input?.array) ? input.array : [];
      const k = Number(input?.k ?? 0);
      if (!Number.isInteger(k) || k < 1 || k > arr.length) return { found: false, items: [] };
      const items = [];
      const deque = [];
      for (let i = 0; i < arr.length; i += 1) {
        if (deque.length && i - deque[0] >= k) deque.shift();
        while (deque.length && arr[deque[deque.length - 1]] < arr[i]) deque.pop();
        deque.push(i);
        if (i + 1 >= k) items.push(arr[deque[0]]);
      }
      return { found: items.length > 0, items };
    }
    case 'knuth-morris-pratt': {
      const text = typeof input?.text === 'string' ? input.text : '';
      const pattern = typeof input?.pattern === 'string' ? input.pattern : '';
      if (pattern.length === 0) {
        return { matches: Array.from({ length: text.length + 1 }, (_, i) => i) };
      }
      if (pattern.length > text.length) return { matches: [] };
      const lps = new Array(pattern.length).fill(0);
      for (let i = 1, len = 0; i < pattern.length;) {
        if (pattern[i] === pattern[len]) {
          len += 1;
          lps[i] = len;
          i += 1;
        } else if (len > 0) {
          len = lps[len - 1];
        } else {
          lps[i] = 0;
          i += 1;
        }
      }
      const matches = [];
      for (let i = 0, j = 0; i < text.length;) {
        if (text[i] === pattern[j]) {
          i += 1;
          j += 1;
          if (j === pattern.length) {
            matches.push(i - j);
            j = lps[j - 1];
          }
        } else if (j > 0) {
          j = lps[j - 1];
        } else {
          i += 1;
        }
      }
      return { matches };
    }
    case 'manachers-algorithm': {
      const text = typeof input?.text === 'string' ? input.text : '';
      if (text.length === 0) return { found: false, start: 0, end: 0, length: 0 };
      const t = `#${text.split('').join('#')}#`;
      const p = new Array(t.length).fill(0);
      let c = 0;
      let r = 0;
      let bestLen = 1;
      let bestStart = 0;
      for (let i = 0; i < t.length; i += 1) {
        const mirror = 2 * c - i;
        if (i < r) p[i] = Math.min(r - i, p[mirror]);
        while (i - 1 - p[i] >= 0 && i + 1 + p[i] < t.length && t[i + 1 + p[i]] === t[i - 1 - p[i]]) {
          p[i] += 1;
        }
        if (i + p[i] > r) {
          c = i;
          r = i + p[i];
        }
        const candLen = p[i];
        const candStart = Math.floor((i - candLen) / 2);
        if (candLen > bestLen || (candLen === bestLen && candStart < bestStart)) {
          bestLen = candLen;
          bestStart = candStart;
        }
      }
      return { found: true, start: bestStart, end: bestStart + bestLen, length: bestLen };
    }
    default:
      return null;
  }
}

function formatResultSummary(result) {
  if (!result) return '';
  if (Array.isArray(result.array)) {
    const preview = result.array.slice(0, 8).join(', ');
    return `[${preview}${result.array.length > 8 ? ', …' : ''}]`;
  }
  if (typeof result.index === 'number') {
    return result.index >= 0 ? `index ${result.index}` : 'not found (-1)';
  }
  if (typeof result.left === 'number' && typeof result.right === 'number') {
    return result.found ? `indices (${result.left}, ${result.right})` : 'no pair found';
  }
  if (typeof result.sum === 'number' || typeof result.sum === 'string') {
    return result.found ? `sum ${result.sum} · [${result.start}, ${result.end})` : 'no window';
  }
  if (Array.isArray(result.items)) {
    return result.found ? `[${result.items.slice(0, 8).join(', ')}${result.items.length > 8 ? ', …' : ''}]` : 'empty';
  }
  if (Array.isArray(result.matches)) {
    return `[${result.matches.slice(0, 8).join(', ')}${result.matches.length > 8 ? ', …' : ''}]`;
  }
  if (typeof result.length === 'number') {
    return result.found ? `[${result.start}, ${result.end}) · len ${result.length}` : 'empty';
  }
  return '';
}

export const ExecutionBackendControl = memo(function ExecutionBackendControl({ algorithmId, input }) {
  const settingsCtx = useOptionalSettings();
  const [localMode, setLocalMode] = useState('auto');
  const executionMode = settingsCtx?.settings?.executionMode || localMode;
  const setExecutionMode = (nextMode) => {
    if (settingsCtx?.updateSettings) {
      settingsCtx.updateSettings({ executionMode: nextMode });
    } else {
      setLocalMode(nextMode);
    }
  };

  const supported = isWasmPilotAlgorithm(algorithmId);
  const serializedInput = useMemo(() => JSON.stringify(input ?? null), [input]);
  const request = useMemo(
    () => ({ algorithmId, serializedInput, executionMode, supported }),
    [algorithmId, serializedInput, executionMode, supported]
  );

  const [storedStatus, setStatusState] = useState(() => ({
    request: null,
    loading: false,
    backendUsed: 'javascript',
    fallbackUsed: false,
    statusLabel: supported ? 'Loading WebAssembly' : 'Executed using JavaScript',
    nativeResult: null,
    timing: null,
    error: null,
  }));

  const statusState = storedStatus.request === request
    ? storedStatus
    : {
        loading: supported,
        backendUsed: null,
        fallbackUsed: false,
        statusLabel: supported
          ? 'Preparing execution'
          : 'Executed using JavaScript',
        nativeResult: null,
        timing: null,
        error: null,
      };

  useEffect(() => {
    if (!supported) {
      setStatusState({
        loading: false,
        backendUsed: 'javascript',
        fallbackUsed: false,
        statusLabel: 'Executed using JavaScript',
        nativeResult: null,
        timing: null,
        error: null,
      });
      return undefined;
    }

    let cancelled = false;
    const parsedInput = JSON.parse(serializedInput);
    setStatusState({
      request,
      loading: true,
      backendUsed: null,
      fallbackUsed: false,
      statusLabel: executionMode === 'javascript'
        ? 'Executing JavaScript'
        : 'Loading WebAssembly',
      nativeResult: null,
      timing: null,
      error: null,
    });

    import('../../algorithms/wasm/executionBridge.js')
      .then(({ executeWithWasmPilot }) => {
        if (cancelled) return null;

        return executeWithWasmPilot(algorithmId, parsedInput, {
          mode: executionMode,
          jsExecute: (inp) => computePilotJsReference(algorithmId, inp),
        });
      })
      .then((res) => {
        if (cancelled) return;
        setStatusState({
          loading: false,
          request,
          backendUsed: res.backendUsed,
          fallbackUsed: res.fallbackUsed,
          statusLabel: res.statusLabel,
          nativeResult: res.nativeResult,
          timing: res.timing,
          error: res.error,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setStatusState({
          loading: false,
          backendUsed: 'javascript',
          request,
          fallbackUsed: true,
          statusLabel: executionMode === 'wasm'
            ? 'WebAssembly unavailable — JavaScript fallback'
            : 'JavaScript fallback',
          nativeResult: computePilotJsReference(algorithmId, parsedInput),
          timing: null,
          error: err?.message || 'WebAssembly bridge error.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [algorithmId, serializedInput, executionMode, supported, request]);

  if (!supported) {
    return (
      <div
        data-testid="execution-backend-indicator"
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22]/70 light:bg-[#F6F8FA] text-xs"
      >
        <div className="flex items-center space-x-2 text-[#8B949E] light:text-[#656D76]">
          <Cpu className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="font-medium text-[#E6EDF3] light:text-[#1F2328]">Backend:</span>
          <span data-testid="execution-backend-status">Executed using JavaScript</span>
        </div>
        <span className="text-[11px] font-mono text-[#8B949E] light:text-[#656D76]">
          JS execution &amp; educational tracing
        </span>
      </div>
    );
  }

  const isWasmActive = statusState.backendUsed === 'wasm' && !statusState.error;
  const resultSummary = formatResultSummary(statusState.nativeResult);

  return (
    <section
      aria-label="Execution Backend Controls"
      data-testid="execution-backend-control"
      className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white p-3 space-y-2 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-400 shrink-0" />
          <span className="font-semibold text-[#E6EDF3] light:text-[#1F2328]">Execution Backend</span>
          <div
            role="group"
            aria-label="Select execution backend mode"
            className="inline-flex rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F0F2F5] p-0.5"
          >
            {MODES.map((m) => {
              const active = executionMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`exec-mode-${m.id}`}
                  aria-label={`Use ${m.label} backend`}
                  aria-pressed={active}
                  onClick={() => setExecutionMode(m.id)}
                  className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-[#8B949E] light:text-[#656D76] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="execution-backend-status"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-[11px] ${
              statusState.loading
                ? 'bg-indigo-500/10 text-indigo-300 light:text-indigo-700 border-indigo-500/30'
                : isWasmActive
                  ? 'bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border-emerald-500/30'
                  : statusState.fallbackUsed
                    ? 'bg-amber-500/10 text-amber-300 light:text-amber-700 border-amber-500/30'
                    : 'bg-cyan-500/10 text-cyan-300 light:text-cyan-700 border-cyan-500/30'
            }`}
          >
            {statusState.loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : statusState.fallbackUsed ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{statusState.statusLabel}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B949E] light:text-[#656D76]">
        <div className="flex flex-wrap items-center gap-3 font-mono">
          {resultSummary && (
            <span data-testid="execution-native-result">
              Result: <strong className="text-[#E6EDF3] light:text-[#1F2328]">{resultSummary}</strong>
            </span>
          )}
          {typeof statusState.timing?.nativeMs === 'number' && (
            <span>WASM compute: {statusState.timing.nativeMs} ms</span>
          )}
          {typeof statusState.timing?.jsMs === 'number' && (
            <span>JS compute: {statusState.timing.jsMs} ms</span>
          )}
          <span>Frames: JavaScript tracer</span>
        </div>

        <details className="text-[11px]">
          <summary className="cursor-pointer inline-flex items-center gap-1 text-indigo-400 light:text-indigo-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded">
            <Info className="w-3 h-3" />
            <span>About WebAssembly pilot</span>
          </summary>
          <p className="mt-1.5 max-w-2xl leading-relaxed text-[#8B949E] light:text-[#656D76]">
            WebAssembly executes compiled C99 kernels from <code>libraries/c</code> in browser linear memory
            across 10 pilot algorithms, while JavaScript generates deterministic step-by-step visualization frames.
            If compiled WASM artifacts are absent or unsupported, AlgoLens falls back transparently to JavaScript.
            Because copying buffers across the JS–WASM boundary has fixed overhead, WASM is not automatically faster
            for small educational inputs.
          </p>
        </details>
      </div>
    </section>
  );
});
