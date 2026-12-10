/**
 * @file CallStackVisualizer.jsx
 * Synchronized call-stack frame inspector for recursive and function-oriented algorithms.
 */

export function CallStackVisualizer({ callStackSnapshot }) {
  if (!callStackSnapshot) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
        Call-stack frame tracing is unavailable for this iterative or non-instrumented algorithm.
      </div>
    );
  }

  const { frames = [], currentDepth = 0, maxDepth = 0, totalCalls = 0, lastEvent = null, recentReturned = [] } =
    callStackSnapshot;

  const displayFrames = [...frames].reverse(); // Top of stack first

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-4 py-3">
        <div>
          <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900">
            Simulated Call Stack Frames
          </h3>
          <p className="text-[11px] text-[#8B949E] light:text-slate-600">
            Active stack frames ordered top-of-stack first, synchronized with playback steps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span>
            Depth: <strong className="text-cyan-400 light:text-cyan-700">{currentDepth}</strong>
          </span>
          <span>
            Max Depth: <strong className="text-indigo-400 light:text-indigo-700">{maxDepth}</strong>
          </span>
          <span>
            Total Calls: <strong className="text-[#E6EDF3] light:text-slate-900">{totalCalls}</strong>
          </span>
        </div>
      </div>

      {lastEvent && (
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-mono text-cyan-300 light:text-cyan-800">
          {lastEvent.kind === 'push' ? 'PUSH' : 'POP'}: {lastEvent.frame.functionName}() @ {lastEvent.frame.hexAddress}
          {lastEvent.kind === 'pop' && lastEvent.frame.returnValue !== undefined
            ? ` → returned ${String(lastEvent.frame.returnValue)}`
            : ''}
        </div>
      )}

      {displayFrames.length === 0 ? (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
          Call stack is currently empty (execution completed or idle).
        </div>
      ) : (
        <div className="space-y-2">
          {displayFrames.map((frame, idx) => {
            const isTop = idx === 0;
            const argEntries = Object.entries(frame.args || {});
            const localEntries = Object.entries(frame.locals || {});
            return (
              <div
                key={frame.frameId}
                className={`rounded-xl border p-3.5 font-mono text-xs space-y-2 ${
                  isTop
                    ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/40'
                    : 'border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-100 text-[10px] text-indigo-300 light:text-indigo-700 font-bold">
                      Depth {frame.depth}
                    </span>
                    <span className="font-bold text-[#E6EDF3] light:text-slate-900">
                      {frame.functionName}()
                    </span>
                    {isTop && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 light:text-cyan-700 text-[10px] font-bold">
                        ACTIVE TOP
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                    {frame.hexAddress} {frame.parentFunctionName ? `• parent: ${frame.parentFunctionName}()` : '• root'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D]/60 light:border-slate-200 px-2.5 py-1.5">
                    <span className="text-[#8B949E] light:text-slate-600">Args: </span>
                    {argEntries.length > 0
                      ? argEntries.map(([k, v]) => `${k}=${String(v)}`).join(', ')
                      : 'Unavailable'}
                  </div>
                  <div className="rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D]/60 light:border-slate-200 px-2.5 py-1.5">
                    <span className="text-[#8B949E] light:text-slate-600">Locals: </span>
                    {localEntries.length > 0
                      ? localEntries.map(([k, v]) => `${k}=${String(v)}`).join(', ')
                      : 'None recorded'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {recentReturned.length > 0 && (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3.5 space-y-1.5">
          <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600">
            Recently Returned Frames
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-mono">
            {recentReturned.map((rf) => (
              <span
                key={rf.frameId}
                className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-slate-100 border border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-700"
              >
                {rf.functionName}() → {rf.returnValue !== undefined ? String(rf.returnValue) : 'void'}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
