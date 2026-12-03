import { GitMerge } from 'lucide-react';

/**
 * DualArrayVisualizer
 * Renders Array A (pointer i), Array B (pointer j), active comparison indicator,
 * and progressively emitted output array for Merge & Intersection parallel algorithms.
 */
export function DualArrayVisualizer({ twoPointerMeta = null }) {
  const arrayA = Array.isArray(twoPointerMeta?.arrayA) ? twoPointerMeta.arrayA : [];
  const arrayB = Array.isArray(twoPointerMeta?.arrayB) ? twoPointerMeta.arrayB : [];
  const outputArray = Array.isArray(twoPointerMeta?.outputArray)
    ? twoPointerMeta.outputArray
    : [];
  const pointerA = typeof twoPointerMeta?.pointerA === 'number' ? twoPointerMeta.pointerA : 0;
  const pointerB = typeof twoPointerMeta?.pointerB === 'number' ? twoPointerMeta.pointerB : 0;
  const comparedA = twoPointerMeta?.comparedA;
  const comparedB = twoPointerMeta?.comparedB;
  const mode = twoPointerMeta?.mode === 'intersection' ? 'Intersection' : 'Merged Output';

  const renderRow = (label, arr, ptr, comparedIdx, accentClass) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          {label} ({arr.length})
        </span>
        <span className="text-[#8B949E]">
          {ptr >= arr.length ? 'Exhausted' : `Cursor = ${ptr}`}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {arr.length === 0 ? (
          <span className="text-xs font-mono text-[#8B949E] italic">[empty]</span>
        ) : (
          arr.map((val, idx) => {
            const isCursor = idx === ptr;
            const isCompared = idx === comparedIdx;
            const isConsumed = idx < ptr;

            let cellStyle =
              'bg-[#1C2128] dark:bg-[#1C2128] light:bg-white border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]';
            if (isCursor) {
              cellStyle = `${accentClass} ring-1`;
            } else if (isCompared) {
              cellStyle = 'bg-amber-500/20 border-amber-400 text-amber-200';
            } else if (isConsumed) {
              cellStyle = 'bg-[#0D1117] border-[#30363D]/40 text-[#8B949E] opacity-55';
            }

            return (
              <div key={idx} className="flex flex-col items-center">
                <span className="h-4 text-[9px] font-mono font-bold text-cyan-300">
                  {isCursor ? (label.includes('A') ? 'i' : 'j') : ''}
                </span>
                <div
                  className={`min-w-[40px] h-10 px-2 rounded-md border font-mono text-xs font-bold flex items-center justify-center ${cellStyle}`}
                >
                  {val}
                </div>
                <span className="text-[9px] font-mono text-[#8B949E]">[{idx}]</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div
      data-testid="dual-array-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-4"
    >
      <div className="flex items-center justify-between border-b border-[#30363D]/60 pb-2.5">
        <div className="flex items-center space-x-2 text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <GitMerge className="w-4 h-4 text-indigo-400" />
          <span>Parallel Two-Pointer Sequences ({mode})</span>
        </div>
        <span className="text-[11px] font-mono text-[#8B949E]">
          i = {pointerA}, j = {pointerB}
        </span>
      </div>

      {renderRow(
        'Array A',
        arrayA,
        pointerA,
        comparedA,
        'bg-indigo-500/20 border-indigo-400 text-indigo-200 ring-indigo-400/50'
      )}
      {renderRow(
        'Array B',
        arrayB,
        pointerB,
        comparedB,
        'bg-amber-500/20 border-amber-400 text-amber-200 ring-amber-400/50'
      )}

      <div className="pt-2 border-t border-[#30363D]/50 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="font-semibold text-emerald-300">{mode} Buffer</span>
          <span className="text-[#8B949E]">{outputArray.length} item(s)</span>
        </div>
        <div
          data-testid="dual-array-output"
          className="flex flex-wrap gap-1.5 min-h-[38px] p-2 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]"
        >
          {outputArray.length === 0 ? (
            <span className="text-xs font-mono text-[#8B949E] italic">[]</span>
          ) : (
            outputArray.map((val, idx) => (
              <span
                key={idx}
                className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold"
              >
                {val}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
