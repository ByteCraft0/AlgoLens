import { useLayoutEffect, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
  Terminal,
  XCircle,
} from 'lucide-react';
import { TestCaseManager } from './TestCaseManager.jsx';
import { RunSuccessCelebration } from './RunSuccessCelebration.jsx';

const TABS = [
  { id: 'output', label: 'Output' },
  { id: 'input', label: 'Input' },
  { id: 'problems', label: 'Problems' },
  { id: 'variables', label: 'Variables', debugOnly: true },
  { id: 'callstack', label: 'Call Stack', debugOnly: true },
  { id: 'timeline', label: 'Timeline', debugOnly: true },
  { id: 'tests', label: 'Tests' },
];

function safeDisplayValue(value) {
  if (typeof value === 'string') return value;
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';

  try {
    return String(value);
  } catch {
    return '[Unavailable value]';
  }
}

function normalizeOutputLines(value) {
  if (Array.isArray(value)) {
    return value.map(line =>
      line == null ? '' : safeDisplayValue(line)
    );
  }

  if (typeof value === 'string') {
    return value.length === 0
      ? []
      : value.split(/\r?\n/);
  }

  return value == null
    ? []
    : [safeDisplayValue(value)];
}

function serializeVariable(value) {
  if (value === undefined) return 'undefined';
  if (typeof value === 'bigint') return `${value}n`;

  const ancestors = [];

  try {
    const result = JSON.stringify(
      value,
      function (key, current) {
        if (typeof current === 'bigint') {
          return `${current}n`;
        }

        if (typeof current === 'number' &&
            !Number.isFinite(current)) {
          return String(current);
        }

        if (current && typeof current === 'object') {
          while (
            ancestors.length &&
            ancestors[ancestors.length - 1] !== this
          ) {
            ancestors.pop();
          }

          if (ancestors.includes(current)) {
            return '[Circular]';
          }

          ancestors.push(current);
        }

        return current;
      }
    );

    return result ?? safeDisplayValue(value);
  } catch {
    return '[Unavailable value]';
  }
}

function scopeEntries(value) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) return [];

  try {
    return Object.entries(value);
  } catch {
    return [];
  }
}

function validMetric(value) {
  return Number.isFinite(value) && value >= 0;
}

function clampHeight(value) {
  return Number.isFinite(value)
    ? Math.min(560, Math.max(120, value))
    : 220;
}

function validRecords(value) {
  return Array.isArray(value)
    ? value.filter(item =>
        item &&
        typeof item === 'object' &&
        !Array.isArray(item)
      )
    : [];
}

export function StudioBottomPanel({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  height,
  onChangeHeight,
  rawInput,
  onInputChange,
  problems: suppliedProblems,
  onJumpToLine,
  execError,
  currentEvent,
  pythonOutput = null,
  supportsTimeTravel = true,
  navigationDisabled = false,
  events: suppliedEvents,
  stepIndex: suppliedStepIndex,
  onStepChange,
  isPlaying,
  onTogglePlay,
  onContinue,
  onStepOver,
  onStepOut,
  traceStale,
  testReport,
  customTestCases = [],
  onUpdateCustomTestCases,
  onRunSingleCustomTest,
  onRunSelectedCustomTests,
  onCancelCustomTests,
  customTestsRunning = false,
  executable = true,
  maximized = false,
  onToggleMaximize,
  onResetLayout,
  celebration = null,
  celebrationEnabled = true,
  celebrationIntensity = 'balanced',
  reducedMotion = false,
}) {
  const dragCleanupRef = useRef(null);

  const safeHeight = clampHeight(height);
  const problems = validRecords(suppliedProblems);

  const events = Array.isArray(suppliedEvents)
    ? suppliedEvents
    : [];

  const stepIndex = Number.isInteger(suppliedStepIndex)
    ? Math.max(
        0,
        Math.min(
          Math.max(0, events.length - 1),
          suppliedStepIndex
        )
      )
    : 0;

  const localEntries = scopeEntries(currentEvent?.locals);
  const globalEntries = scopeEntries(currentEvent?.globals);
  const callStack = validRecords(currentEvent?.callStack);
  const reportResults = validRecords(testReport?.results);

  const stdoutLines = normalizeOutputLines(
    pythonOutput?.stdout ?? pythonOutput?.output
  );

  const stderrLines = normalizeOutputLines(
    pythonOutput?.stderr
  );

  const traceOutputLines = normalizeOutputLines(
    currentEvent?.output
  );

  const effectiveTab =
    supportsTimeTravel ||
    !TABS.some(tab => tab.id === activeTab && tab.debugOnly)
      ? activeTab
      : 'output';

  useLayoutEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, [collapsed, maximized, onChangeHeight]);

  const startVerticalDrag = (e) => {
    if (
      collapsed ||
      maximized ||
      e.button !== 0 ||
      !Number.isFinite(e.clientY)
    ) return;

    e.preventDefault();

    // Invalidate any previous drag before creating another.
    dragCleanupRef.current?.();

    const startY = e.clientY;
    const startHeight = safeHeight;

    const onMove = (moveEvent) => {
      if (
        dragCleanupRef.current !== stopDrag ||
        !Number.isFinite(moveEvent.clientY)
      ) return;

      const deltaY = startY - moveEvent.clientY;

      onChangeHeight?.(
        clampHeight(startHeight + deltaY)
      );
    };

    const stopDrag = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('blur', stopDrag);

      if (dragCleanupRef.current === stopDrag) {
        dragCleanupRef.current = null;
      }
    };

    dragCleanupRef.current = stopDrag;

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('blur', stopDrag);
  };

  const panelStyle = collapsed
    ? { height: '36px' }
    : maximized
      ? { height: '65vh', minHeight: '280px' }
      : { height: `${safeHeight}px` };

  const hasCelebrationGlow = Boolean(celebration && celebrationEnabled);

  return (
    <section
      aria-label="Execution and Debugging Panels"
      data-testid="studio-bottom-panel"
      data-maximized={maximized ? 'true' : 'false'}
      className={[
        'border-t bg-[#161B22] light:bg-white flex flex-col relative transition-shadow duration-300',
        hasCelebrationGlow
          ? 'border-emerald-400/75 ring-1 ring-emerald-400/50 shadow-[0_-4px_24px_rgba(16,185,129,0.24)]'
          : 'border-[#30363D] light:border-slate-200',
      ].join(' ')}
      style={panelStyle}
    >
      {!collapsed && !maximized && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize Output Panel"
          data-testid="bottom-panel-resizer"
          onMouseDown={startVerticalDrag}
          className="h-1.5 w-full cursor-row-resize bg-transparent hover:bg-cyan-500/40 transition-colors shrink-0"
        />
      )}
      {/* Panel Header / Tabs */}
      <div className="h-9 px-2 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between gap-2 bg-[#0D1117] light:bg-slate-100 shrink-0">
        <div role="tablist" className="flex items-center gap-1 overflow-x-auto">
          {TABS.filter((tab) => supportsTimeTravel || !tab.debugOnly).map((tab) => {
            const selected = effectiveTab === tab.id;
            const badge =
              tab.id === 'problems' && problems.length > 0
                ? problems.length
                : tab.id === 'tests' && testReport?.supported
                  ? `${testReport.passedCount}/${testReport.totalCount}`
                  : null;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  onSelectTab(tab.id);
                  if (collapsed) onToggleCollapse();
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap flex items-center gap-1.5 ${
                  selected && !collapsed
                    ? 'bg-[#212830] light:bg-white text-[#E6EDF3] light:text-slate-900 border border-[#30363D] light:border-slate-300'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {badge !== null && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#C8102E]/20 text-[#F1F5F9] light:text-[#C8102E] font-mono text-[10px]">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <RunSuccessCelebration
            celebration={celebration}
            enabled={celebrationEnabled}
            reducedMotion={reducedMotion}
            intensity={celebrationIntensity}
          />
          {!collapsed && (
            <>
              <button
                type="button"
                aria-label="Decrease Panel Height"
                onClick={() => onChangeHeight?.(clampHeight(safeHeight - 40))}
                className="hidden sm:inline-flex px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 text-[10px] font-mono text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase Panel Height"
                onClick={() => onChangeHeight?.(clampHeight(safeHeight + 40))}
                className="hidden sm:inline-flex px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 text-[10px] font-mono text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
              >
                +
              </button>
              {onToggleMaximize && (
                <button
                  type="button"
                  aria-label={maximized ? 'Restore output size' : 'Maximize output'}
                  title={maximized ? 'Restore previous size' : 'Maximize output'}
                  onClick={onToggleMaximize}
                  className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
                >
                  {maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              )}
              {onResetLayout && (
                <button
                  type="button"
                  aria-label="Reset layout"
                  title="Reset layout"
                  onClick={onResetLayout}
                  className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
          <button
            type="button"
            aria-label={collapsed ? 'Expand Bottom Panel' : 'Collapse Bottom Panel'}
            title={collapsed ? 'Expand output' : 'Collapse output'}
            onClick={onToggleCollapse}
            className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Persistent Time-Travel Transport Bar (Educational JS Debugger only) */}
          {supportsTimeTravel && (
          <div className="px-3 py-1.5 border-b border-[#30363D] light:border-slate-200 bg-[#0D1117]/70 light:bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-label="Jump to Start"
                disabled={navigationDisabled || traceStale || events.length === 0}
                onClick={() => onStepChange(0)}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Step Backward"
                disabled={navigationDisabled || traceStale || events.length === 0 || stepIndex <= 0}
                onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <StepBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Pause Playback' : 'Play Trace'}
                disabled={navigationDisabled || traceStale || events.length === 0}
                onClick={onTogglePlay}
                className="px-2.5 py-1 rounded bg-[#123A70] hover:bg-[#194c91] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                aria-label="Step Forward"
                disabled={navigationDisabled || traceStale || events.length === 0 || stepIndex >= events.length - 1}
                onClick={() => onStepChange(Math.min(events.length - 1, stepIndex + 1))}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <StepForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jump to End"
                disabled={navigationDisabled || traceStale || events.length === 0}
                onClick={() => onStepChange(Math.max(0, events.length - 1))}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={navigationDisabled || traceStale || events.length === 0}
                onClick={onContinue}
                className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[11px] disabled:opacity-40"
              >
                Continue
              </button>
              <button
                type="button"
                disabled={navigationDisabled || traceStale || events.length === 0}
                onClick={onStepOver}
                className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[11px] disabled:opacity-40"
              >
                Step Over
              </button>
              <button
                type="button"
                disabled={navigationDisabled || traceStale || events.length === 0}
                onClick={onStepOut}
                className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[11px] disabled:opacity-40"
              >
                Step Out
              </button>
            </div>
            <div className="flex items-center gap-2 min-w-[160px] flex-1 max-w-xs">
              <input
                type="range"
                aria-label="Execution Timeline Scrub"
                min={0}
                max={Math.max(0, events.length - 1)}
                value={stepIndex}
                disabled={navigationDisabled || traceStale || events.length === 0}
                onChange={(e) => onStepChange(Number(e.target.value))}
                className="w-full accent-[#C8102E]"
              />
              <span className="text-[11px] font-mono text-[#8B949E] tabular-nums shrink-0">
                {events.length > 0 ? `${stepIndex + 1} / ${events.length}` : '0 / 0'}
              </span>
            </div>
          </div>
          )}

          <div className="flex-1 overflow-y-auto p-3 text-xs">
          {effectiveTab === 'output' && (() => {
            const compilerWarnings = Array.isArray(pythonOutput?.compilerDiagnostics)
              ? pythonOutput.compilerDiagnostics.filter((d) => d?.severity === 'warning')
              : [];
            return (
            <div className="space-y-2">
              {execError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200 light:text-rose-900">
                  <strong>Diagnostic:</strong> {execError}
                </div>
              )}
              {compilerWarnings.length > 0 && (
                <div
                  data-testid="compiler-warnings-panel"
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-200 light:text-amber-900 space-y-1 font-mono text-[11px]"
                >
                  <div className="font-sans font-semibold text-xs">
                    Compiler Warnings ({compilerWarnings.length})
                  </div>
                  {compilerWarnings.map((w, idx) => (
                    <div key={`warn-${idx}`}>
                      {w.file || 'main.c'}:{w.line || 1}:{w.column || 1}: {w.message}
                    </div>
                  ))}
                </div>
              )}
              <div className="rounded-lg bg-[#010409] light:bg-slate-900 text-emerald-300 font-mono text-[11px] p-3 min-h-[88px] space-y-1 whitespace-pre-wrap break-words">
                <div className="flex items-center justify-between gap-2 text-[#8B949E] mb-1">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Console Output</span>
                  </span>
                  {pythonOutput && (
                    <span className="text-[10px] text-cyan-300 flex flex-wrap items-center gap-1.5">
                      <span>
                        {pythonOutput.languageId === 'python'
                          ? `Python ${pythonOutput.pythonVersion || '3'}`
                          : `${pythonOutput.runtimeName || pythonOutput.languageId || 'Local Runtime'}`}
                      </span>
                      {pythonOutput.languageStandard && pythonOutput.languageStandard !== 'N/A' && (
                        <span>• {pythonOutput.languageStandard}</span>
                      )}
                      {validMetric(pythonOutput.compileDurationMs) && (
                        <span>• Compile {pythonOutput.compileDurationMs} ms</span>
                      )}
                      <span>
                        • Run{' '}
                        {validMetric(pythonOutput.executionDurationMs)
                          ? `${pythonOutput.executionDurationMs} ms`
                          : validMetric(pythonOutput.durationMs)
                            ? `${pythonOutput.durationMs} ms`
                            : 'N/A'}
                      </span>
                      {validMetric(pythonOutput.memoryUsageBytes) && (
                        <span>• Wasm Mem {(pythonOutput.memoryUsageBytes / (1024 * 1024)).toFixed(1)} MB</span>
                      )}
                    </span>
                  )}
                </div>
                {pythonOutput ? (
                  <>
                    {stdoutLines.length === 0 && stderrLines.length === 0 ? (
                      <span className="text-slate-500">Program finished with no output.</span>
                    ) : (
                      <>
                        {stdoutLines.map((line, idx) => (
                          <div key={`py-out-${idx}`}>{line}</div>
                        ))}
                        {stderrLines.map((line, idx) => (
                          <div key={`py-err-${idx}`} className="text-rose-400">
                            {line}
                          </div>
                        ))}
                      </>
                    )}
                  </>
                ) : traceOutputLines.length === 0 ? (
                  <span className="text-slate-500">No console output at this step.</span>
                ) : (
                  traceOutputLines.map((line, idx) => <div key={idx}>{line}</div>)
                )}
              </div>
            </div>
            );
          })()}

          {effectiveTab === 'input' && (
            <div className="space-y-2 max-w-2xl">
              <label
                htmlFor="studio-program-input"
                className="font-semibold text-[#E6EDF3] light:text-slate-900 block"
              >
                {supportsTimeTravel
                  ? 'Program Input (INPUT global)'
                  : 'Standard Input (stdin)'}
              </label>

              <textarea
                id="studio-program-input"
                aria-label="Program Input"
                value={rawInput ?? ''}
                onChange={(e) => onInputChange(e.target.value)}
                rows={5}
                spellCheck={false}
                placeholder={
                  supportsTimeTravel
                    ? 'e.g. [14, 7, 23, 9, 42]'
                    : 'Enter each input value on a separate line'
                }
                className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-2 font-mono text-[#E6EDF3] light:text-slate-900 resize-y"
              />

              <p className="text-[11px] text-[#8B949E]">
                {supportsTimeTravel ? (
                  <>
                    Parsed as JSON and injected as the read-only
                    <code> INPUT </code> constant.
                  </>
                ) : (
                  <>
                    Enter standard input before running the program.
                    For Python, each input() call reads one line.
                  </>
                )}
              </p>
            </div>
          )}

{effectiveTab === 'problems' && (
            <div className="space-y-1.5">
              {problems.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>No syntax or subset constraint problems detected.</span>
                </div>
              ) : (
                problems.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onJumpToLine(p.line)}
                    className="w-full text-left rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 flex items-start gap-2 hover:bg-rose-500/15"
                  >
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono text-[11px] text-rose-200 light:text-rose-900">
                        Ln {p.line}, Col {p.column}: {p.message}
                      </div>
                      <div className="text-[10px] text-[#8B949E]">{p.source}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {effectiveTab === 'variables' && (
            <div>
              {!currentEvent ? (
                <p className="text-[#8B949E]">Run code to inspect local and global variables.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200 p-2.5">
                    <div className="text-[11px] font-mono text-[#8B949E] mb-1">Local Scope</div>
                    {localEntries.length === 0 ? (
                      <span className="text-[#8B949E] text-[11px]">None</span>
                    ) : (
                      localEntries.map(([k, v]) => (
                        <div key={k} className="font-mono text-[11px] truncate">
                          <span className="text-amber-300 light:text-amber-700">{k}</span>: {serializeVariable(v)}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200 p-2.5">
                    <div className="text-[11px] font-mono text-[#8B949E] mb-1">Global Scope</div>
                    {globalEntries.length === 0 ? (
                      <span className="text-[#8B949E] text-[11px]">None</span>
                    ) : (
                      globalEntries.map(([k, v]) => (
                        <div key={k} className="font-mono text-[11px] truncate">
                          <span className="text-cyan-300 light:text-cyan-700">{k}</span>: {serializeVariable(v)}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {effectiveTab === 'callstack' && (
            <div>
              {!currentEvent ? (
                <p className="text-[#8B949E]">Run code to inspect the active call stack.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {callStack.map((frame, i) => (
                    <span
                      key={`${frame.id}-${i}`}
                      className="px-2.5 py-1 rounded bg-[#0D1117] light:bg-slate-100 border border-[#30363D] light:border-slate-300 font-mono text-[11px]"
                    >
                      {safeDisplayValue(frame.name ?? 'Anonymous')} (L{safeDisplayValue(frame.line ?? '?')})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {effectiveTab === 'timeline' && (
            <div className="space-y-3">
              {!supportsTimeTravel && (
                <div className="text-xs text-[#8B949E]">
                  Time-travel debugging and line breakpoints are available for Educational JavaScript. Python runs in the isolated Pyodide WASM sandbox.
                </div>
              )}
              {traceStale && supportsTimeTravel && (
                <div className="text-xs text-amber-300 light:text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Source or input edited — click Run & Trace to refresh execution history.</span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Jump to Start"
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onClick={() => onStepChange(0)}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Step Backward"
                  disabled={navigationDisabled || traceStale || events.length === 0 || stepIndex <= 0}
                  onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <StepBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={isPlaying ? 'Pause Playback' : 'Play Trace'}
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onClick={onTogglePlay}
                  className="px-3 py-2 rounded-lg bg-[#123A70] hover:bg-[#194c91] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Step Forward"
                  disabled={navigationDisabled || traceStale || events.length === 0 || stepIndex >= events.length - 1}
                  onClick={() => onStepChange(Math.min(events.length - 1, stepIndex + 1))}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <StepForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Jump to End"
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onClick={() => onStepChange(Math.max(0, events.length - 1))}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onClick={onContinue}
                  className="px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-xs disabled:opacity-40"
                >
                  Continue
                </button>
                <button
                  type="button"
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onClick={onStepOver}
                  className="px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-xs disabled:opacity-40"
                >
                  Step Over
                </button>
                <button
                  type="button"
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onClick={onStepOut}
                  className="px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-xs disabled:opacity-40"
                >
                  Step Out
                </button>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  aria-label="Execution Timeline Scrub"
                  min={0}
                  max={Math.max(0, events.length - 1)}
                  value={stepIndex}
                  disabled={navigationDisabled || traceStale || events.length === 0}
                  onChange={(e) => onStepChange(Number(e.target.value))}
                  className="w-full accent-[#C8102E]"
                />
                <span className="text-xs font-mono text-[#8B949E] tabular-nums shrink-0">
                  {events.length > 0 ? `${stepIndex + 1} / ${events.length}` : '0 / 0'}
                </span>
              </div>
            </div>
          )}

          {effectiveTab === 'tests' && (
            <div className="space-y-3">
              {testReport && (
                <div className="space-y-2 pb-2 border-b border-[#30363D] light:border-slate-200">
                  {!testReport.supported ? (
                    <p className="text-[#8B949E]">{testReport.message}</p>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 font-semibold">
                        {testReport.allPassed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400" />
                        )}
                        <span>
                          Passed {testReport.passedCount} / {testReport.totalCount} test cases
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {reportResults.map((r, i) => (
                          <div
                            key={i}
                            className={`rounded-lg border p-2 font-mono text-[11px] ${
                              r.passed
                                ? 'border-emerald-500/30 bg-emerald-500/10'
                                : 'border-rose-500/30 bg-rose-500/10'
                            }`}
                          >
                            <div className="font-semibold">{r.passed ? 'PASS' : 'FAIL'}: {r.name}</div>
                            <div className="text-[#8B949E] truncate">Expected: {safeDisplayValue(r.expectedOutput)}</div>
                            <div className="truncate">Actual: {safeDisplayValue(r.actualOutput)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {onUpdateCustomTestCases && (
                <TestCaseManager
                  testCases={customTestCases}
                  onUpdateTestCases={onUpdateCustomTestCases}
                  onRunSingleTest={onRunSingleCustomTest}
                  onRunSelectedTests={onRunSelectedCustomTests}
                  onCancelTests={onCancelCustomTests}
                  running={customTestsRunning}
                  executable={executable}
                  testReport={testReport}
                />
              )}
            </div>
          )}
        </div>
        </div>
      )}
    </section>
  );
}
