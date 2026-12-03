import { LayoutGrid } from 'lucide-react';

/**
 * SearchBlockVisualizer
 * Displays Jump Search blocks or Indexed Sequential Search index-table entries,
 * highlighting the active block, eliminated blocks, and linear refinement region.
 */
export function SearchBlockVisualizer({ searchBlocks = null }) {
  if (!searchBlocks) return null;

  const { mode = 'jump', phase = '', blockSize = 1, activeBlockIndex = null, blocks = [] } =
    searchBlocks;

  return (
    <div
      data-testid="search-block-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3.5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/40 pb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <LayoutGrid className="w-4 h-4 text-cyan-400" />
          <span>{mode === 'indexed' ? 'Auxiliary Block Index Table' : 'Jump Block Partitioning'}</span>
        </h3>
        <div className="flex items-center space-x-2 text-[11px] font-mono text-[#8B949E]">
          <span>Block Size: {blockSize}</span>
          {phase && (
            <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
              {phase}
            </span>
          )}
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="text-xs font-mono text-[#8B949E] py-2">
          Constructing index table entries...
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {blocks.map((blk, idx) => {
            const isActive = idx === activeBlockIndex;
            const isFound = blk.status === 'found';
            const isElim = blk.status === 'eliminated';
            let cardClass =
              'bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]';
            if (isFound) {
              cardClass = 'bg-emerald-500/15 border-emerald-400 text-emerald-300';
            } else if (isActive) {
              cardClass = 'bg-blue-500/15 border-blue-400 text-blue-300 ring-1 ring-blue-400/40';
            } else if (isElim) {
              cardClass = 'bg-[#0D1117]/60 border-[#30363D]/50 text-[#8B949E] opacity-55';
            }

            return (
              <div
                key={blk.id ?? idx}
                data-testid={`search-block-${idx}`}
                className={`p-2 rounded-lg border text-xs font-mono space-y-0.5 ${cardClass}`}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold">{blk.label}</span>
                  <span>
                    [{blk.start}..{blk.end}]
                  </span>
                </div>
                <div className="text-[11px]">
                  {mode === 'indexed'
                    ? `maxKey: ${blk.maxVal}`
                    : `endVal: ${blk.endValue}`}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
