import { Layers, ArrowRight } from 'lucide-react';

/**
 * Reusable Live Call Stack Panel.
 * Displays active recursive activation records in top-of-stack-first order
 * synchronized with deterministic playback frames.
 */
export function CallStackPanel({
  callStack = [],
  activeCallId = null,
  maxDepthReached = 0,
  maxActiveFrames = 0,
}) {
  // Render top of stack first (LIFO debugger convention)
  const framesTopFirst = Array.isArray(callStack) ? [...callStack].reverse() : [];

  const getStageBadgeClass = (stage, isMergeFn) => {
    if (stage === 'base-case') return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    if (stage === 'compare') return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    if (stage === 'free') return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    if (stage === 'return') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (isMergeFn) return 'bg-amber-500/10 text-amber-300 border-amber-500/25';
    return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  };

  return (
    <div
      data-testid="call-stack-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs"
    >
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Live Call Stack
          </h3>
        </div>

        <div className="flex items-center space-x-2 text-[11px] font-mono text-[#8B949E]">
          <span>Frames: {framesTopFirst.length}</span>
          <span>•</span>
          <span>Peak: {maxActiveFrames}</span>
          <span>•</span>
          <span>Max Depth: {maxDepthReached}</span>
        </div>
      </div>

      {/* Stack Body */}
      <div className="p-3 space-y-2 max-h-72 overflow-y-auto bg-[#0D1117]/60 dark:bg-[#0D1117]/60 light:bg-[#F6F8FA]">
        {framesTopFirst.length === 0 ? (
          <div
            data-testid="call-stack-empty"
            className="py-5 px-3 text-center text-xs text-[#8B949E] font-mono border border-dashed border-[#30363D] rounded-lg"
          >
            Call stack empty (execution idle or returned to main)
          </div>
        ) : (
          framesTopFirst.map((frame, idx) => {
            const isTop = idx === 0 || frame.callId === activeCallId;
            const isMergeFn = frame.functionName === 'merge';
            return (
              <div
                key={frame.callId}
                data-testid={`stack-frame-${frame.callId}`}
                className={`p-2.5 rounded-lg border transition-colors text-xs ${
                  isTop
                    ? isMergeFn
                      ? 'bg-amber-500/10 border-amber-400/50 shadow-xs'
                      : 'bg-indigo-500/10 border-indigo-400/50 shadow-xs'
                    : 'bg-[#161B22] dark:bg-[#161B22] light:bg-white border-[#30363D] opacity-85'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center space-x-1.5 font-mono">
                    {isTop && (
                      <ArrowRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isMergeFn ? 'text-amber-400' : 'text-indigo-400'
                        }`}
                      />
                    )}
                    <span
                      className={`font-bold ${
                        isMergeFn ? 'text-amber-300' : 'text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]'
                      }`}
                    >
                      {frame.functionName}
                    </span>
                    <span className="text-[#8B949E]">
                      (L={frame.left}
                      {frame.mid !== null && frame.mid !== undefined ? `, M=${frame.mid}` : ''}, R=
                      {frame.right})
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${getStageBadgeClass(
                        frame.stage,
                        isMergeFn
                      )}`}
                    >
                      {frame.stage}
                    </span>
                    {isTop && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-indigo-600 text-white">
                        ACTIVE
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#8B949E]">
                  <div className="flex items-center space-x-2">
                    <span>ID: #{frame.callId}</span>
                    <span>•</span>
                    <span>Depth: {frame.depth}</span>
                    {frame.isBaseCase && (
                      <span className="text-cyan-400 font-semibold">• Base Case</span>
                    )}
                  </div>

                  {frame.locals && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      {frame.locals.n1 !== undefined && <span>n1={frame.locals.n1}</span>}
                      {frame.locals.n2 !== undefined && <span>n2={frame.locals.n2}</span>}
                      {frame.locals.i !== undefined && <span>i={frame.locals.i}</span>}
                      {frame.locals.j !== undefined && <span>j={frame.locals.j}</span>}
                      {frame.locals.k !== undefined && <span>k={frame.locals.k}</span>}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
