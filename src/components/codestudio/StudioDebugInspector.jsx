import {
  CircleDot,
  Layers,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

function safeSnapshotText(value, fallback = '') {
  if (value == null) return fallback;

  try {
    const text = typeof value === 'bigint'
      ? `${value}n`
      : String(value);

    return text.length > 240
      ? `${text.slice(0, 240)}...`
      : text;
  } catch {
    return '[Unavailable value]';
  }
}

function normalizeBreakpoints(value) {
  if (!(value instanceof Set) && !Array.isArray(value)) {
    return [];
  }

  return [...new Set(
    Array.from(value).filter(line =>
      Number.isSafeInteger(line) && line > 0
    )
  )].sort((a, b) => a - b);
}

function validBreakpointInput(value) {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number'
  ) return false;

  const text = String(value).trim();

  if (!/^\d+$/.test(text)) return false;

  const line = Number(text);

  return Number.isSafeInteger(line) && line > 0;
}

function normalizeArraySnapshots(value) {
  if (!Array.isArray(value)) return [];

  return value.filter(item =>
    item &&
    typeof item === 'object' &&
    !Array.isArray(item) &&
    typeof item.name === 'string' &&
    Array.isArray(item.values)
  );
}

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
  const safeBreakpoints = normalizeBreakpoints(breakpoints);
  const validInput = validBreakpointInput(bpLineInput);
  const arrays = normalizeArraySnapshots(currentEvent?.arrays);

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
            Breakpoints ({safeBreakpoints.length})
          </span>

          {safeBreakpoints.length > 0 && (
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
            step={1}
            aria-label="Breakpoint Line Number"
            aria-invalid={!validInput && Boolean(bpLineInput)}
            value={bpLineInput ?? ''}
            onChange={(e) => onBpLineInputChange?.(e.target.value)}
            className="w-16 rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white px-2 py-1 font-mono text-[#E6EDF3] light:text-slate-900"
          />

          <button
            type="button"
            disabled={!validInput}
            onClick={() => {
              if (validInput) {
                onToggleBreakpoint?.(
                  String(bpLineInput).trim()
                );
              }
            }}
            className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#212830] light:bg-slate-200 text-[11px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Toggle Line
          </button>
        </div>

        <div className="font-mono text-[11px] text-[#8B949E] truncate">
          Lines: {safeBreakpoints.join(', ') || 'None'}
        </div>
      </div>

      {/* Live Snapshot */}
      <div className="space-y-2">
        <div className="text-[11px] font-mono uppercase text-[#8B949E]">
          Execution Snapshot
        </div>

        {!currentEvent ? (
          <p className="text-[#8B949E] text-[11px]">
            Run code to inspect active line, scope variables, and array states.
          </p>
        ) : (
          <div className="space-y-2.5">
            <div className="font-mono text-[11px] text-[#8B949E]">
              Event:{' '}
              <span className="text-cyan-300 light:text-cyan-700">
                {safeSnapshotText(currentEvent.eventType, 'Unknown')}
              </span>
              {' — '}
              {safeSnapshotText(currentEvent.instruction)}
            </div>

            {arrays.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-[#8B949E]">
                  Array State
                </div>

                {arrays.slice(0, 2).map((arrObj, arrayIndex) => (
                  <div
                    key={`${arrObj.name}-${arrayIndex}`}
                    className="space-y-1"
                  >
                    <div className="font-mono text-[11px] text-[#E6EDF3] light:text-slate-800">
                      {safeSnapshotText(arrObj.name)} [{arrObj.values.length}]
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {arrObj.values.slice(0, 20).map((val, idx) => (
                        <div
                          key={idx}
                          className="px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-100 font-mono text-[11px]"
                        >
                          {safeSnapshotText(
                            val,
                            val === null ? 'null' : 'undefined'
                          )}
                        </div>
                      ))}

                      {arrObj.values.length > 20 && (
                        <span className="text-[10px] text-[#8B949E]">
                          +{arrObj.values.length - 20} more values
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {arrays.length > 2 && (
                  <p className="text-[10px] text-[#8B949E]">
                    +{arrays.length - 2} more arrays
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}