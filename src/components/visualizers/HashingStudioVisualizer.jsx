/**
 * @file HashingStudioVisualizer.jsx
 * Interactive Hash Table Studio visualizer for Separate Chaining and Open Addressing
 * (Linear Probing, Quadratic Probing, Double Hashing).
 */

import { ArrowRight, AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { SlotStatus } from '../../algorithms/hashing/hashEngine.js';

export function HashingStudioVisualizer({ frame }) {
  const snapshot = frame?.snapshot;
  if (!snapshot || snapshot.kind !== 'hashing' || !Array.isArray(snapshot.buckets) || !Array.isArray(snapshot.slots)) {
    return null;
  }

  const isChaining = snapshot.strategy === 'hash-separate-chaining';
  const activeBucket = snapshot.activeBucket;
  const matchedBucket = snapshot.matchedBucket;
  const collisionSet = new Set(snapshot.collisionBuckets || []);
  const probeSeq = snapshot.probeSequence || [];

  return (
    <div className="space-y-3">
      {/* Hash Formula & Load Factor Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="text-[#8B949E]">Hash:</span>
          <span className="text-cyan-400 font-semibold">
            {snapshot.formula || `Capacity m = ${snapshot.capacity}`}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            Size: <strong className="text-[#E6EDF3] light:text-[#1F2328]">{snapshot.size}/{snapshot.capacity}</strong>
          </span>
          <span>
            Load α: <strong className="text-indigo-400">{snapshot.loadFactor}</strong>
          </span>
        </div>
      </div>

      {/* Probe Sequence Strip */}
      {probeSeq.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F8FAFC] text-xs font-mono">
          <span className="text-[#8B949E] mr-1">Probe sequence:</span>
          {probeSeq.map((b, i) => (
            <span key={`probe-${i}-${b}`} className="inline-flex items-center gap-1">
              <span
                className={`px-2 py-0.5 rounded border ${
                  b === matchedBucket
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : collisionSet.has(b)
                    ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                    : 'border-amber-400 bg-amber-500/20 text-amber-300'
                }`}
              >
                {b}
              </span>
              {i < probeSeq.length - 1 && <ArrowRight className="w-3 h-3 text-[#8B949E]" />}
            </span>
          ))}
        </div>
      )}

      {/* Main Bucket / Slot Grid */}
      <div className="p-4 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F8FAFC] bg-[radial-gradient(#262C36_1px,transparent_1px)] light:bg-[radial-gradient(#D0D7DE_1px,transparent_1px)] [background-size:18px_18px]">
        {isChaining ? (
          <div className="space-y-2">
            {snapshot.buckets.map((chain, idx) => {
              const isAct = activeBucket === idx;
              const isMatch = matchedBucket === idx;
              return (
                <div
                  key={`bucket-${idx}`}
                  className={`flex items-center gap-2 p-2 rounded-lg border transition-all ${
                    isMatch
                      ? 'border-emerald-400 bg-emerald-500/10'
                      : isAct
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white'
                  }`}
                >
                  <div className="w-12 shrink-0 text-center py-1 rounded bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] light:border-[#D0D7DE] text-xs font-mono font-bold text-indigo-400">
                    [{idx}]
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8B949E] shrink-0" />
                  {chain.length === 0 ? (
                    <span className="text-xs font-mono text-[#8B949E]">NULL</span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {chain.map((node, ni) => (
                        <div key={node.id} className="flex items-center gap-1.5">
                          <div className="px-2.5 py-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 text-xs font-mono">
                            <span className="font-bold text-[#E6EDF3] light:text-[#1F2328]">{node.key}</span>
                            <span className="ml-1.5 text-[10px] text-cyan-400">{node.address}</span>
                          </div>
                          {ni < chain.length - 1 && <ArrowRight className="w-3 h-3 text-[#8B949E]" />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {snapshot.slots.map((slot) => {
              const isMatch = matchedBucket === slot.index;
              const isColl = collisionSet.has(slot.index);
              const isAct = activeBucket === slot.index;
              return (
                <div
                  key={`slot-${slot.index}`}
                  className={`p-2.5 rounded-lg border transition-all duration-200 ${
                    isMatch
                      ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_0_10px_rgba(52,211,153,0.3)] algolens-node-pulse'
                      : isColl
                      ? 'border-rose-400 bg-rose-500/15 algolens-node-pulse'
                      : isAct
                      ? 'border-amber-400 bg-amber-500/15 algolens-node-pulse'
                      : 'border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className="text-[#8B949E]">Slot [{slot.index}]</span>
                    {slot.status === SlotStatus.OCCUPIED && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> OCC
                      </span>
                    )}
                    {slot.status === SlotStatus.DELETED && (
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        <Trash2 className="w-3 h-3" /> TOMB
                      </span>
                    )}
                    {slot.status === SlotStatus.EMPTY && (
                      <span className="text-[#8B949E]">EMPTY</span>
                    )}
                  </div>
                  <div className="text-sm font-mono font-bold text-[#E6EDF3] light:text-[#1F2328]">
                    {slot.status === SlotStatus.OCCUPIED
                      ? slot.key
                      : slot.status === SlotStatus.DELETED
                      ? '† DELETED'
                      : '—'}
                  </div>
                  {isColl && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-rose-400">
                      <AlertTriangle className="w-3 h-3" /> Collision
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
