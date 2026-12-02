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
  maxActiveQuickSortFrames = undefined,
  maxActiveHeapifyFrames = undefined,
}) {
  // Render top of stack first (LIFO debugger convention)
  const framesTopFirst = Array.isArray(callStack) ? [...callStack].reverse() : [];
  const activeQuickSortCount = framesTopFirst.filter((f) => f.functionName === 'quickSort').length;
  const activeHeapifyCount = framesTopFirst.filter((f) => f.functionName === 'heapify').length;
  const isQuickSortStack =
    maxActiveQuickSortFrames !== undefined ||
    framesTopFirst.some((f) => f.functionName === 'quickSort' || f.functionName === 'partition');
  const isHeapSortStack =
    maxActiveHeapifyFrames !== undefined ||
    framesTopFirst.some((f) => f.functionName === 'heapSort' || f.functionName === 'heapify');

  const getStageBadgeClass = (stage, fnName) => {
    if (stage === 'base-case') return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    if (stage === 'pivot') return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
    if (
      stage === 'compare' ||
      stage === 'left-compare' ||
      stage === 'right-compare' ||
      stage === 'crossing-check'
    )
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    if (
      stage === 'swap' ||
      stage === 'swap-prep' ||
      stage === 'self-swap' ||
      stage === 'final-pivot-swap'
    )
      return 'bg-pink-500/15 text-pink-300 border-pink-500/30';
    if (stage === 'free') return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    if (stage === 'return') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (fnName === 'merge' || fnName === 'partition')
      return 'bg-amber-500/10 text-amber-300 border-amber-500/25';
    if (fnName === 'swap') return 'bg-pink-500/10 text-pink-300 border-pink-500/25';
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

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[#8B949E]">
          {isQuickSortStack ? (
            <>
              <span data-testid="call-stack-qs-count">
                quickSort: {activeQuickSortCount} (Peak {maxActiveQuickSortFrames ?? 0})
              </span>
              <span>•</span>
              <span data-testid="call-stack-total-count">
                Total: {framesTopFirst.length} (Peak {maxActiveFrames})
              </span>
              <span>•</span>
              <span>Max Depth: {maxDepthReached}</span>
            </>
          ) : isHeapSortStack ? (
            <>
              <span data-testid="call-stack-heapify-count">
                heapify: {activeHeapifyCount} (Peak {maxActiveHeapifyFrames ?? 0})
              </span>
              <span>•</span>
              <span data-testid="call-stack-total-count">
                Stack: {framesTopFirst.length} (Peak {maxActiveFrames})
              </span>
              <span>•</span>
              <span>Heapify Depth: {maxDepthReached}</span>
            </>
          ) : (
            <>
              <span>Frames: {framesTopFirst.length}</span>
              <span>•</span>
              <span>Peak: {maxActiveFrames}</span>
              <span>•</span>
              <span>Max Depth: {maxDepthReached}</span>
            </>
          )}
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
            const isHelperFn = frame.functionName === 'merge' || frame.functionName === 'partition';
            const isSwapFn = frame.functionName === 'swap';
            const isHeapSortFn = frame.functionName === 'heapSort';
            const isHeapifyFn = frame.functionName === 'heapify';
            const isQsFamily =
              frame.functionName === 'quickSort' ||
              frame.functionName === 'partition' ||
              frame.functionName === 'swap';
            return (
              <div
                key={frame.callId}
                data-testid={`stack-frame-${frame.callId}`}
                className={`p-2.5 rounded-lg border transition-colors text-xs ${
                  isTop
                    ? isSwapFn
                      ? 'bg-pink-500/10 border-pink-400/50 shadow-xs'
                      : isHelperFn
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
                          isSwapFn ? 'text-pink-400' : isHelperFn ? 'text-amber-400' : 'text-indigo-400'
                        }`}
                      />
                    )}
                    <span
                      className={`font-bold ${
                        isSwapFn
                          ? 'text-pink-300'
                          : isHelperFn
                            ? 'text-amber-300'
                            : 'text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]'
                      }`}
                    >
                      {frame.functionName}
                    </span>
                    <span className="text-[#8B949E]">
                      {isSwapFn
                        ? `(${frame.locals?.p || frame.locals?.a || frame.left}, ${
                            frame.locals?.q || frame.locals?.b || frame.right
                          })`
                        : isHeapSortFn
                          ? `(n=${frame.locals?.n ?? frame.right + 1})`
                          : isHeapifyFn
                            ? `(n=${frame.locals?.n ?? ''}, i=${frame.locals?.i ?? frame.left})`
                            : isQsFamily
                              ? `(low=${frame.left}, high=${frame.right}${
                                  frame.mid !== null && frame.mid !== undefined ? `, pi=${frame.mid}` : ''
                                })`
                              : `(L=${frame.left}${
                                  frame.mid !== null && frame.mid !== undefined ? `, M=${frame.mid}` : ''
                                }, R=${frame.right})`}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${getStageBadgeClass(
                        frame.stage,
                        frame.functionName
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
                    {frame.locals?.isSelfSwap && (
                      <span className="text-pink-400 font-semibold">• Self-Swap</span>
                    )}
                  </div>

                  {frame.locals && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      {frame.locals.pivot !== undefined && <span>pivot={frame.locals.pivot}</span>}
                      {frame.locals.n1 !== undefined && <span>n1={frame.locals.n1}</span>}
                      {frame.locals.n2 !== undefined && <span>n2={frame.locals.n2}</span>}
                      {frame.locals.i !== undefined && <span>i={frame.locals.i}</span>}
                      {frame.locals.j !== undefined && <span>j={frame.locals.j}</span>}
                      {frame.locals.k !== undefined && <span>k={frame.locals.k}</span>}
                      {frame.locals.pi !== undefined && <span>pi={frame.locals.pi}</span>}
                      {frame.locals.largest !== undefined && <span>largest={frame.locals.largest}</span>}
                      {frame.locals.smallest !== undefined && <span>smallest={frame.locals.smallest}</span>}
                      {frame.locals.left !== undefined && <span>left={frame.locals.left}</span>}
                      {frame.locals.right !== undefined && <span>right={frame.locals.right}</span>}
                      {frame.locals.heapSize !== undefined && <span>heapSize={frame.locals.heapSize}</span>}
                      {frame.locals.temp !== undefined && <span>temp={frame.locals.temp}</span>}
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
