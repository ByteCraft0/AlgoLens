import { memo } from 'react';
import { DSMode } from '../../algorithms/dataStructures/contracts.js';

const STATE_STYLES = {
  normal: 'border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-[#1F2328]',
  active: 'border-indigo-400 bg-indigo-500/15 text-indigo-200 light:text-indigo-900 ring-2 ring-indigo-500/40',
  visited: 'border-cyan-400 bg-cyan-500/15 text-cyan-200 light:text-cyan-900',
  new: 'border-emerald-400 bg-emerald-500/15 text-emerald-200 light:text-emerald-900 ring-2 ring-emerald-500/40',
  matched: 'border-amber-400 bg-amber-500/20 text-amber-200 light:text-amber-900 ring-2 ring-amber-500/40',
  deleted: 'border-rose-400/70 bg-rose-500/15 text-rose-300 light:text-rose-800 border-dashed opacity-80',
};

const STATE_BADGE = {
  active: 'ACTIVE',
  visited: 'VISITED',
  new: 'ALLOC',
  matched: 'MATCH',
  deleted: 'FREED',
};

function LinkedNodeCard({ node, isDoubly, showAddress }) {
  const style = STATE_STYLES[node.state] || STATE_STYLES.normal;
  const badge = STATE_BADGE[node.state];
  return (
    <div
      data-testid={`ds-node-${node.id}`}
      className={`relative min-w-[132px] rounded-xl border p-2.5 transition-all duration-200 shrink-0 ${
        node.state === 'new' || node.state === 'active' || node.state === 'matched'
          ? 'algolens-node-pulse'
          : ''
      } ${style}`}
    >
      {node.pointers && node.pointers.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {node.pointers.map((ptr) => (
            <span
              key={ptr}
              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-indigo-500/25 text-indigo-300 light:text-indigo-800 border border-indigo-400/40"
            >
              {ptr}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#8B949E] light:text-[#656D76]">
        <span>{node.id}</span>
        {showAddress && <span>{node.address}</span>}
      </div>
      <div className="my-1.5 text-center text-lg font-mono font-bold">
        {node.value}
      </div>
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#8B949E] light:text-[#656D76] border-t border-[#30363D]/50 pt-1">
        {isDoubly && <span>prev:{node.prevAddress === 'NULL' ? '∅' : node.prevAddress}</span>}
        <span>next:{node.nextAddress === 'NULL' ? '∅' : node.nextAddress}</span>
      </div>
      {badge && (
        <div className="mt-1 text-center text-[9px] font-mono font-semibold tracking-wider uppercase opacity-90">
          [{badge}]
        </div>
      )}
    </div>
  );
}

export const DataStructureVisualizer = memo(function DataStructureVisualizer({ frame, showAddresses = true }) {
  const snapshot = frame?.snapshot;
  if (!snapshot) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] p-6 text-center text-xs font-mono text-[#8B949E]">
        No visualization snapshot available.
      </div>
    );
  }

  const { mode, nodes, arrayState, twoStackState, expressionState, intermediate, headAddress, tailAddress } = snapshot;
  const isDoubly = mode === DSMode.DOUBLY || mode === DSMode.LINKED_DEQUE;
  const isCircular = mode === DSMode.CIRCULAR;

  return (
    <div className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 text-[#8B949E] light:text-[#656D76]">
          <span className="px-2 py-0.5 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] light:text-[#1F2328]">
            Mode: {mode}
          </span>
          <span>Size: {snapshot.size}</span>
          {!arrayState && !twoStackState && !expressionState && (
            <>
              <span>head={headAddress}</span>
              <span>tail={tailAddress}</span>
            </>
          )}
        </div>
        {intermediate && (
          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 light:text-amber-800 border border-amber-500/30">
            Intermediate Pointer State
          </span>
        )}
      </div>

      {/* Linked Structures */}
      {!arrayState && !twoStackState && !expressionState && (
        <div className="overflow-x-auto pb-2" role="region" aria-label="Linked Node Diagram">
          {nodes.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-[#8B949E]">
              Empty structure (head = NULL, tail = NULL)
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-max py-2">
              {nodes.map((node, idx) => (
                <div key={node.id} className="flex items-center gap-2">
                  <LinkedNodeCard node={node} isDoubly={isDoubly} showAddress={showAddresses} />
                  {idx < nodes.length - 1 && !node.detached && !node.deleted && (
                    <div
                      className={`flex flex-col items-center text-xs font-mono transition-all duration-200 ${
                        node.state === 'active' || node.state === 'new'
                          ? 'text-cyan-400 scale-105 font-semibold'
                          : 'text-indigo-400'
                      }`}
                    >
                      <span>next →</span>
                      {isDoubly && <span className="text-cyan-400">← prev</span>}
                    </div>
                  )}
                </div>
              ))}
              {isCircular && nodes.some((n) => !n.deleted && !n.detached) ? (
                <div className="px-2.5 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 light:text-cyan-800 text-xs font-mono">
                  ↺ tail.next → head ({headAddress})
                </div>
              ) : (
                <div className="px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] text-xs font-mono">
                  NULL
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Array-Backed Structures */}
      {arrayState && (
        <div className="space-y-2 overflow-x-auto pb-2" role="region" aria-label="Array Slots Diagram">
          <div className="flex flex-wrap gap-3 text-xs font-mono text-[#8B949E]">
            <span>Capacity: {arrayState.capacity}</span>
            {mode === DSMode.ARRAY_STACK && <span>top = {arrayState.topIndex}</span>}
            {mode !== DSMode.ARRAY_STACK && (
              <>
                <span>front = {arrayState.frontIndex}</span>
                <span>rear = {arrayState.rearIndex}</span>
              </>
            )}
          </div>
          <div className="flex items-stretch gap-2 min-w-max py-2">
            {arrayState.slots.map((slot) => {
              const isTop = mode === DSMode.ARRAY_STACK && slot.index === arrayState.topIndex;
              const isFront = mode !== DSMode.ARRAY_STACK && slot.index === arrayState.frontIndex;
              const isRear = mode !== DSMode.ARRAY_STACK && slot.index === arrayState.rearIndex;
              const slotClass = slot.occupied
                ? slot.state === 'new'
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200 light:text-emerald-900'
                  : 'border-indigo-400/60 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-[#1F2328]'
                : slot.state === 'consumed'
                ? 'border-rose-500/30 bg-rose-500/5 text-[#8B949E] border-dashed'
                : 'border-[#30363D] light:border-[#D0D7DE] bg-[#161B22]/40 light:bg-white/60 text-[#8B949E]';
              return (
                <div key={slot.index} className={`w-20 rounded-lg border p-2 text-center font-mono ${slotClass}`}>
                  <div className="text-[10px] text-[#8B949E]">[{slot.index}]</div>
                  <div className="text-base font-bold my-1">{slot.occupied ? slot.value : '—'}</div>
                  <div className="flex flex-wrap justify-center gap-1 min-h-[16px]">
                    {isTop && <span className="px-1 rounded bg-indigo-500/25 text-indigo-300 text-[9px]">TOP</span>}
                    {isFront && <span className="px-1 rounded bg-cyan-500/25 text-cyan-300 text-[9px]">FRONT</span>}
                    {isRear && <span className="px-1 rounded bg-emerald-500/25 text-emerald-300 text-[9px]">REAR</span>}
                    {slot.state === 'consumed' && <span className="text-[9px] text-rose-400">USED</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Two-Stack Queue */}
      {twoStackState && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#30363D] light:border-[#D0D7DE] p-3 bg-[#161B22] light:bg-white">
            <div className="text-xs font-mono font-semibold text-indigo-400 mb-2">
              inStack (Enqueue Target) [{twoStackState.inStack.length}]
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[36px]">
              {twoStackState.inStack.length === 0 ? (
                <span className="text-xs font-mono text-[#8B949E]">Empty</span>
              ) : (
                twoStackState.inStack.map((v, i) => (
                  <span key={i} className="px-2.5 py-1 rounded border border-indigo-500/40 bg-indigo-500/10 font-mono text-xs">
                    {v}
                  </span>
                ))
              )}
            </div>
          </div>
          <div className="rounded-lg border border-[#30363D] light:border-[#D0D7DE] p-3 bg-[#161B22] light:bg-white">
            <div className="text-xs font-mono font-semibold text-cyan-400 mb-2">
              outStack (Dequeue/Peek Source) [{twoStackState.outStack.length}]
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[36px]">
              {twoStackState.outStack.length === 0 ? (
                <span className="text-xs font-mono text-[#8B949E]">Empty</span>
              ) : (
                twoStackState.outStack.map((v, i) => (
                  <span key={i} className="px-2.5 py-1 rounded border border-cyan-500/40 bg-cyan-500/10 font-mono text-xs">
                    {v}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expression Stack / Postfix */}
      {expressionState && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {expressionState.tokens.length === 0 ? (
              <span className="text-xs font-mono text-[#8B949E]">Enter an expression and click Run.</span>
            ) : (
              expressionState.tokens.map((tok, i) => {
                const isActive = i === expressionState.activeIndex;
                return (
                  <span
                    key={i}
                    className={`px-2 py-1 rounded border font-mono text-xs ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200 light:text-indigo-900 font-bold'
                        : 'border-[#30363D] light:border-[#D0D7DE] text-[#8B949E]'
                    }`}
                  >
                    {tok}
                  </span>
                );
              })
            )}
          </div>
          <div className="rounded-lg border border-[#30363D] light:border-[#D0D7DE] p-3 bg-[#161B22] light:bg-white">
            <div className="text-xs font-mono text-[#8B949E] mb-1.5">
              Evaluation Stack (bottom → top)
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[32px]">
              {expressionState.stack.length === 0 ? (
                <span className="text-xs font-mono text-[#8B949E]">[empty]</span>
              ) : (
                expressionState.stack.map((item, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-500/10 font-mono text-xs">
                    {String(item)}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Step Description */}
      <div className="text-xs font-mono text-[#E6EDF3] light:text-[#1F2328] bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded-lg px-3 py-2">
        {frame?.description || 'Ready.'}
      </div>
    </div>
  );
});
