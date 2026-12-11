import { CircleDot, Layers, PanelRightClose, PanelRightOpen } from 'lucide-react';

export function StudioDebugInspector({
  collapsed,
  onToggleCollapse,
  breakpoints,
  bpLineInput,
  onBpLineInputChange,
  onToggleBreakpoint,
  onClearBreakpoints,
  currentEvent,
}) {
  if (collapsed) {
    return (
      <div className="border-l border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-1.5 flex flex-col items-center">
        <button
          type="button"
          aria-label="Expand Debug Inspector"
          onClick={onToggleCollapse}
          className="p-1.5 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E]"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Debugging Inspector"
      className="border-l border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3 space-y-4 overflow-y-auto text-xs"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-xs uppercase tracking-wider text-[#8B949E] flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span>Debug Inspector</span>
        </h2>
        <button
          type="button"
          aria-label="Collapse Debug Inspector"
          onClick={onToggleCollapse}
          className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E]"
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Breakpoints */}
      <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[#E6EDF3] light:text-slate-900 flex items-center gap-1.5">
            <CircleDot className="w-3.5 h-3.5 text-[#C8102E]" />
            Breakpoints ({breakpoints.size})
          </span>
          {breakpoints.size > 0 && (
            <button
              type="button"
              onClick={onClearBreakpoints}
              className="text-[11px] text-rose-400 hover:underline"
            >
              Clear All
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={1}
            aria-label="Breakpoint Line Number"
            value={bpLineInput}
            onChange={(e) => onBpLineInputChange(e.target.value)}
            className="w-16 rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white px-2 py-1 font-mono text-[#E6EDF3] light:text-slate-900"
          />
          <button
            type="button"
            onClick={() => onToggleBreakpoint(bpLineInput)}
            className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#212830] light:bg-slate-200 text-[11px] font-medium"
          >
            Toggle Line
          </button>
        </div>
        <div className="font-mono text-[11px] text-[#8B949E] truncate">
          Lines: {Array.from(breakpoints).sort((a, b) => a - b).join(', ') || 'None'}
        </div>
      </div>

      {/* Live Snapshot */}
      <div className="space-y-2">
        <div className="text-[11px] font-mono uppercase text-[#8B949E]">Execution Snapshot</div>
        {!currentEvent ? (
          <p className="text-[#8B949E] text-[11px]">
            Run code to inspect active line, scope variables, and array states.
          </p>
        ) : (
          <div className="space-y-2.5">
            <div className="font-mono text-[11px] text-[#8B949E]">
              Event: <span className="text-cyan-300 light:text-cyan-700">{currentEvent.eventType}</span> —{' '}
              {currentEvent.instruction}
            </div>

            {currentEvent.arrays?.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-[#8B949E]">Array State</div>
                {currentEvent.arrays.slice(0, 2).map((arrObj) => (
                  <div key={arrObj.name} className="space-y-1">
                    <div className="font-mono text-[11px] text-[#E6EDF3] light:text-slate-800">
                      {arrObj.name} [{arrObj.values.length}]
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {arrObj.values.slice(0, 20).map((val, idx) => (
                        <div
                          key={idx}
                          className="px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-100 font-mono text-[11px]"
                        >
                          {String(val)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
