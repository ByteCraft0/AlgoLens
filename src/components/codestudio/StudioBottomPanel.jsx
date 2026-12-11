import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
  Terminal,
  XCircle,
} from 'lucide-react';

const TABS = [
  { id: 'output', label: 'Output' },
  { id: 'input', label: 'Input' },
  { id: 'problems', label: 'Problems' },
  { id: 'variables', label: 'Variables' },
  { id: 'callstack', label: 'Call Stack' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'tests', label: 'Tests' },
];

export function StudioBottomPanel({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  height,
  onChangeHeight,
  rawInput,
  onInputChange,
  problems,
  onJumpToLine,
  execError,
  currentEvent,
  pythonOutput = null,
  supportsTimeTravel = true,
  events,
  stepIndex,
  onStepChange,
  isPlaying,
  onTogglePlay,
  onContinue,
  onStepOver,
  onStepOut,
  traceStale,
  testReport,
}) {
  return (
    <section
      aria-label="Execution and Debugging Panels"
      className="border-t border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white flex flex-col"
      style={{ height: collapsed ? '36px' : `${height}px` }}
    >
      {/* Panel Header / Tabs */}
      <div className="h-9 px-2 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between gap-2 bg-[#0D1117] light:bg-slate-100 shrink-0">
        <div role="tablist" className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const selected = activeTab === tab.id;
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
          {!collapsed && (
            <>
              <button
                type="button"
                aria-label="Decrease Panel Height"
                onClick={() => onChangeHeight(Math.max(150, height - 40))}
                className="px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 text-[10px] font-mono text-[#8B949E]"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase Panel Height"
                onClick={() => onChangeHeight(Math.min(420, height + 40))}
                className="px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 text-[10px] font-mono text-[#8B949E]"
              >
                +
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={collapsed ? 'Expand Bottom Panel' : 'Collapse Bottom Panel'}
            onClick={onToggleCollapse}
            className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E]"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Persistent Time-Travel Transport Bar */}
          <div className="px-3 py-1.5 border-b border-[#30363D] light:border-slate-200 bg-[#0D1117]/70 light:bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-label="Jump to Start"
                disabled={events.length === 0}
                onClick={() => onStepChange(0)}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Step Backward"
                disabled={events.length === 0 || stepIndex <= 0}
                onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <StepBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Pause Playback' : 'Play Trace'}
                disabled={events.length === 0}
                onClick={onTogglePlay}
                className="px-2.5 py-1 rounded bg-[#123A70] hover:bg-[#194c91] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                aria-label="Step Forward"
                disabled={events.length === 0 || stepIndex >= events.length - 1}
                onClick={() => onStepChange(Math.min(events.length - 1, stepIndex + 1))}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <StepForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Jump to End"
                disabled={events.length === 0}
                onClick={() => onStepChange(Math.max(0, events.length - 1))}
                className="p-1.5 rounded border border-[#30363D] light:border-slate-300 disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={events.length === 0}
                onClick={onContinue}
                className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[11px] disabled:opacity-40"
              >
                Continue
              </button>
              <button
                type="button"
                disabled={events.length === 0}
                onClick={onStepOver}
                className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[11px] disabled:opacity-40"
              >
                Step Over
              </button>
              <button
                type="button"
                disabled={events.length === 0}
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
                disabled={events.length === 0}
                onChange={(e) => onStepChange(Number(e.target.value))}
                className="w-full accent-[#C8102E]"
              />
              <span className="text-[11px] font-mono text-[#8B949E] tabular-nums shrink-0">
                {events.length > 0 ? `${stepIndex + 1} / ${events.length}` : '0 / 0'}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 text-xs">
          {activeTab === 'output' && (
            <div className="space-y-2">
              {execError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-200 light:text-rose-900">
                  <strong>Diagnostic:</strong> {execError}
                </div>
              )}
              <div className="rounded-lg bg-[#010409] light:bg-slate-900 text-emerald-300 font-mono text-[11px] p-3 min-h-[88px] space-y-1">
                <div className="flex items-center justify-between gap-2 text-[#8B949E] mb-1">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Console Output</span>
                  </span>
                  {pythonOutput && (
                    <span className="text-[10px] text-cyan-300">
                      Python {pythonOutput.pythonVersion || '3'} • {pythonOutput.durationMs ?? 0} ms
                    </span>
                  )}
                </div>
                {pythonOutput ? (
                  <>
                    {(pythonOutput.output || []).length === 0 && (pythonOutput.stderr || []).length === 0 ? (
                      <span className="text-slate-500">Program finished with no output.</span>
                    ) : (
                      <>
                        {(pythonOutput.output || []).map((line, idx) => (
                          <div key={`py-out-${idx}`}>{line}</div>
                        ))}
                        {(pythonOutput.stderr || []).map((line, idx) => (
                          <div key={`py-err-${idx}`} className="text-rose-400">
                            {line}
                          </div>
                        ))}
                      </>
                    )}
                  </>
                ) : (currentEvent?.output || []).length === 0 ? (
                  <span className="text-slate-500">No console output at this step.</span>
                ) : (
                  currentEvent.output.map((line, idx) => <div key={idx}>{line}</div>)
                )}
              </div>
            </div>
          )}

          {activeTab === 'input' && (
            <div className="space-y-2 max-w-2xl">
              <label className="font-semibold text-[#E6EDF3] light:text-slate-900 block">
                Program Input (`INPUT` global)
              </label>
              <input
                type="text"
                aria-label="Program Input"
                value={rawInput}
                onChange={(e) => onInputChange(e.target.value)}
                placeholder="e.g. [14, 7, 23, 9, 42]"
                className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-2 font-mono text-[#E6EDF3] light:text-slate-900"
              />
              <p className="text-[11px] text-[#8B949E]">
                Parsed as JSON (arrays, numbers, strings, booleans) and injected as the read-only <code>INPUT</code> constant.
              </p>
            </div>
          )}

          {activeTab === 'problems' && (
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

          {activeTab === 'variables' && (
            <div>
              {!currentEvent ? (
                <p className="text-[#8B949E]">Run code to inspect local and global variables.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200 p-2.5">
                    <div className="text-[11px] font-mono text-[#8B949E] mb-1">Local Scope</div>
                    {Object.keys(currentEvent.locals).length === 0 ? (
                      <span className="text-[#8B949E] text-[11px]">None</span>
                    ) : (
                      Object.entries(currentEvent.locals).map(([k, v]) => (
                        <div key={k} className="font-mono text-[11px] truncate">
                          <span className="text-amber-300 light:text-amber-700">{k}</span>: {JSON.stringify(v)}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200 p-2.5">
                    <div className="text-[11px] font-mono text-[#8B949E] mb-1">Global Scope</div>
                    {Object.keys(currentEvent.globals).length === 0 ? (
                      <span className="text-[#8B949E] text-[11px]">None</span>
                    ) : (
                      Object.entries(currentEvent.globals).map(([k, v]) => (
                        <div key={k} className="font-mono text-[11px] truncate">
                          <span className="text-cyan-300 light:text-cyan-700">{k}</span>: {JSON.stringify(v)}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'callstack' && (
            <div>
              {!currentEvent ? (
                <p className="text-[#8B949E]">Run code to inspect the active call stack.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {currentEvent.callStack.map((frame, i) => (
                    <span
                      key={`${frame.id}-${i}`}
                      className="px-2.5 py-1 rounded bg-[#0D1117] light:bg-slate-100 border border-[#30363D] light:border-slate-300 font-mono text-[11px]"
                    >
                      {frame.name} (L{frame.line})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'timeline' && (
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
                  disabled={events.length === 0}
                  onClick={() => onStepChange(0)}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Step Backward"
                  disabled={events.length === 0 || stepIndex <= 0}
                  onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <StepBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={isPlaying ? 'Pause Playback' : 'Play Trace'}
                  disabled={events.length === 0}
                  onClick={onTogglePlay}
                  className="px-3 py-2 rounded-lg bg-[#123A70] hover:bg-[#194c91] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Step Forward"
                  disabled={events.length === 0 || stepIndex >= events.length - 1}
                  onClick={() => onStepChange(Math.min(events.length - 1, stepIndex + 1))}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <StepForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Jump to End"
                  disabled={events.length === 0}
                  onClick={() => onStepChange(Math.max(0, events.length - 1))}
                  className="p-2 rounded-lg border border-[#30363D] light:border-slate-300 disabled:opacity-40"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={events.length === 0}
                  onClick={onContinue}
                  className="px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-xs disabled:opacity-40"
                >
                  Continue
                </button>
                <button
                  type="button"
                  disabled={events.length === 0}
                  onClick={onStepOver}
                  className="px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 text-xs disabled:opacity-40"
                >
                  Step Over
                </button>
                <button
                  type="button"
                  disabled={events.length === 0}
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
                  disabled={events.length === 0}
                  onChange={(e) => onStepChange(Number(e.target.value))}
                  className="w-full accent-[#C8102E]"
                />
                <span className="text-xs font-mono text-[#8B949E] tabular-nums shrink-0">
                  {events.length > 0 ? `${stepIndex + 1} / ${events.length}` : '0 / 0'}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'tests' && (
            <div className="space-y-2">
              {!testReport ? (
                <p className="text-[#8B949E]">Click Submit to evaluate supported test cases.</p>
              ) : !testReport.supported ? (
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
                    {testReport.results.map((r, i) => (
                      <div
                        key={i}
                        className={`rounded-lg border p-2 font-mono text-[11px] ${
                          r.passed
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        <div className="font-semibold">{r.passed ? 'PASS' : 'FAIL'}: {r.name}</div>
                        <div className="text-[#8B949E] truncate">Expected: {r.expectedOutput}</div>
                        <div className="truncate">Actual: {r.actualOutput}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      )}
    </section>
  );
}
