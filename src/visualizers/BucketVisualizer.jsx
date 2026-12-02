import { Layers, ArrowRight } from 'lucide-react';

/**
 * Reusable Bucket / Distribution Container Visualizer Component.
 * Designed for Bucket Sort, Radix Sort, Pigeonhole Sort, and distribution passes.
 */
export function BucketVisualizer({ bucketState = null }) {
  if (!bucketState || !Array.isArray(bucketState.buckets)) {
    return (
      <div
        data-testid="bucket-visualizer-idle"
        className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl px-4 py-3 text-xs text-[#8B949E]"
      >
        Bucket containers are inactive in this execution frame.
      </div>
    );
  }

  const { phase = 'idle', phaseLabel, activeBucketId = null, activePass = null, buckets = [] } = bucketState;

  return (
    <div
      data-testid="bucket-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3 sm:p-4 space-y-3"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/70 pb-2">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Distribution Buckets ({buckets.length})
          </span>
          {activePass !== null && activePass !== undefined && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              Pass #{activePass}
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2 text-[10px] font-mono">
          <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 uppercase">
            {phaseLabel || phase}
          </span>
        </div>
      </div>

      {/* Responsive Bucket Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {buckets.map((bucket) => {
          const isActive = activeBucketId !== null && activeBucketId === bucket.id;
          const items = Array.isArray(bucket.items) ? bucket.items : [];

          return (
            <div
              key={bucket.id}
              data-testid={`bucket-slot-${bucket.id}`}
              className={`rounded-lg border p-2.5 flex flex-col space-y-2 transition-all ${
                isActive
                  ? 'bg-indigo-500/10 border-indigo-400 ring-1 ring-indigo-400/40'
                  : 'bg-[#0D1117]/80 border-[#30363D]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className={`font-semibold ${isActive ? 'text-indigo-300' : 'text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]'}`}>
                  {bucket.label}
                </span>
                <span className="px-1.5 py-0.2 rounded bg-[#161B22] border border-[#30363D] text-[10px] text-[#8B949E]">
                  {items.length} item{items.length === 1 ? '' : 's'}
                </span>
              </div>

              {bucket.rangeLabel && (
                <div className="text-[10px] font-mono text-[#8B949E]">{bucket.rangeLabel}</div>
              )}

              <div className="flex flex-wrap gap-1.5 min-h-[34px] items-center">
                {items.length === 0 ? (
                  <span className="text-[10px] font-mono text-[#8B949E]/70 italic">empty</span>
                ) : (
                  items.map((item, idx) => (
                    <span
                      key={item.id ?? `${bucket.id}-item-${idx}`}
                      className={`inline-flex items-center px-2 py-1 rounded border text-xs font-mono font-bold ${
                        item.status === 'active' || item.status === 'inserted'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : item.status === 'comparing'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-[#161B22] border-[#30363D] text-[#E6EDF3]'
                      }`}
                    >
                      {item.value}
                      {item.tag && <sup className="text-[9px] text-cyan-400 ml-0.5">{item.tag}</sup>}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {phase === 'collect' && (
        <div className="flex items-center justify-center space-x-2 text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg py-1.5 px-3">
          <span>Sequential Bucket Collection</span>
          <ArrowRight className="w-3.5 h-3.5" />
          <span>Main Array</span>
        </div>
      )}
    </div>
  );
}
