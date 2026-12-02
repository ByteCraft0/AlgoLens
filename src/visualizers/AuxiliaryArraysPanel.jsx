import { Cpu, ArrowDown, ArrowRight } from 'lucide-react';

/**
 * Auxiliary Temporary Arrays (L and R) Panel for Merge Sort.
 * Appears when L and R are dynamically allocated during merge() and disappears when released.
 */
export function AuxiliaryArraysPanel({ auxiliary = null }) {
  if (!auxiliary) {
    return (
      <div
        data-testid="aux-arrays-idle"
        className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <div className="flex items-center space-x-2 text-[#8B949E]">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold uppercase tracking-wider text-[11px]">
            Auxiliary Buffers (L &amp; R):
          </span>
          <span className="font-mono text-[11px]">Not allocated (0 active slots)</span>
        </div>
        <span className="font-mono text-[10px] text-[#8B949E]">
          Allocated dynamically inside merge()
        </span>
      </div>
    );
  }

  const {
    leftBounds,
    rightBounds,
    n1,
    n2,
    leftArray = [],
    rightArray = [],
    pointers = {},
    activeCopyTarget,
    activeWriteTarget,
    isFreed,
  } = auxiliary;

  const renderSlot = (item, idx, arrayName, activePointer) => {
    const isPointer = activePointer === idx;
    const isCopiedNow =
      activeCopyTarget && activeCopyTarget.array === arrayName && activeCopyTarget.index === idx;
    const isWrittenNow =
      activeWriteTarget &&
      activeWriteTarget.sourceArray === arrayName &&
      activeWriteTarget.sourceIndex === idx;
    const isConsumed = item.status === 'consumed';
    const isComparing = item.status === 'comparing';
    const isEmpty = item.status === 'empty' || item.value === null;

    let boxClass = 'bg-[#0D1117] border-[#30363D] text-[#E6EDF3]';
    if (isFreed) {
      boxClass = 'bg-rose-500/10 border-rose-500/40 border-dashed text-rose-300 opacity-65';
    } else if (isEmpty) {
      boxClass = 'bg-[#0D1117] border-dashed border-[#30363D] text-[#8B949E]';
    } else if (isWrittenNow) {
      boxClass = 'bg-cyan-500/20 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50';
    } else if (isComparing) {
      boxClass = 'bg-amber-500/20 border-amber-400 text-amber-200 ring-1 ring-amber-400/50';
    } else if (isCopiedNow) {
      boxClass = 'bg-indigo-500/20 border-indigo-400 text-indigo-200 algolens-key-insert';
    } else if (isConsumed) {
      boxClass = 'bg-emerald-500/10 border-emerald-500/30 text-[#8B949E] opacity-55';
    }

    return (
      <div
        key={`${arrayName}-${idx}`}
        data-testid={`aux-${arrayName}-slot-${idx}`}
        className="flex flex-col items-center space-y-1 min-w-[44px]"
      >
        <div className="h-4 flex items-center justify-center text-[10px] font-mono font-bold">
          {isPointer && !isFreed ? (
            <span className="text-amber-400 flex items-center space-x-0.5">
              <span>{arrayName === 'L' ? 'i' : 'j'}</span>
              <ArrowDown className="w-2.5 h-2.5" />
            </span>
          ) : null}
        </div>
        <div
          className={`w-11 h-10 rounded-lg border flex flex-col items-center justify-center font-mono text-xs font-bold transition-all ${boxClass}`}
        >
          {isEmpty ? (
            <span className="text-[10px]">—</span>
          ) : (
            <span>
              {item.value}
              {item.tag && <sup className="text-[9px] text-cyan-400 ml-0.5">{item.tag}</sup>}
            </span>
          )}
        </div>
        <span className="text-[10px] font-mono text-[#8B949E]">
          {arrayName}[{idx}]
        </span>
      </div>
    );
  };

  return (
    <div
      data-testid="aux-arrays-panel"
      className={`bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border rounded-xl p-3.5 shadow-xs space-y-3 ${
        isFreed
          ? 'border-rose-500/50 bg-rose-500/5'
          : 'border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/60 pb-2">
        <div className="flex items-center space-x-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Temporary Buffers (L &amp; R)
          </h3>
          {isFreed ? (
            <span
              data-testid="aux-freed-badge"
              className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30"
            >
              free(L); free(R); — Releasing
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              {n1 + n2} slots (~{(n1 + n2) * 4} C bytes)
            </span>
          )}
        </div>

        {/* Pointers & Bounds */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-1.5 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E]">
            left={pointers.left}, mid={pointers.mid}, right={pointers.right}
          </span>
          {pointers.i !== null && pointers.i !== undefined && (
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
              i={pointers.i}
            </span>
          )}
          {pointers.j !== null && pointers.j !== undefined && (
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
              j={pointers.j}
            </span>
          )}
          {pointers.k !== null && pointers.k !== undefined && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300">
              k={pointers.k}
            </span>
          )}
        </div>
      </div>

      {/* L and R Buffers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Left Temporary Array L */}
        <div
          data-testid="aux-array-L"
          className="p-2.5 rounded-lg bg-[#0D1117]/80 border border-[#30363D] space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="font-semibold text-indigo-300">
              L[{n1}] ← arr[{leftBounds[0]}..{leftBounds[1]}]
            </span>
            <span className="text-[#8B949E]">
              {leftArray.filter((x) => x.status === 'consumed').length}/{n1} written
            </span>
          </div>
          <div className="flex flex-wrap items-end gap-1.5 overflow-x-auto pb-1">
            {leftArray.map((item, idx) => renderSlot(item, idx, 'L', pointers.i))}
          </div>
        </div>

        {/* Right Temporary Array R */}
        <div
          data-testid="aux-array-R"
          className="p-2.5 rounded-lg bg-[#0D1117]/80 border border-[#30363D] space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="font-semibold text-cyan-300">
              R[{n2}] ← arr[{rightBounds[0]}..{rightBounds[1]}]
            </span>
            <span className="text-[#8B949E]">
              {rightArray.filter((x) => x.status === 'consumed').length}/{n2} written
            </span>
          </div>
          <div className="flex flex-wrap items-end gap-1.5 overflow-x-auto pb-1">
            {rightArray.map((item, idx) => renderSlot(item, idx, 'R', pointers.j))}
          </div>
        </div>
      </div>

      {/* Active Data Movement Indicator */}
      {(activeCopyTarget || activeWriteTarget) && !isFreed && (
        <div className="flex items-center justify-center space-x-2 text-[11px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 rounded-lg py-1.5 px-3">
          {activeCopyTarget && (
            <>
              <span>arr[{activeCopyTarget.sourceIndex}]</span>
              <ArrowRight className="w-3.5 h-3.5" />
              <span>
                {activeCopyTarget.array}[{activeCopyTarget.index}]
              </span>
              <span className="text-[#8B949E]">(copy to temporary buffer)</span>
            </>
          )}
          {activeWriteTarget && (
            <>
              <span>
                {activeWriteTarget.sourceArray}[{activeWriteTarget.sourceIndex}]
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
              <span>arr[{activeWriteTarget.destIndex}]</span>
              <span className="text-[#8B949E]">(write-back to main array)</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
