/**
 * @file CacheSimulatorPanel.jsx
 * Interactive educational CPU cache inspector showing geometry controls,
 * set/way contents, tag/index/offset decomposition, and hit/miss/eviction metrics.
 */

import { validateCacheConfig } from '../../hardware/cacheSimulator.js';

export function CacheSimulatorPanel({
  cacheSnapshot,
  cacheConfig,
  onChangeCacheConfig,
}) {
  const validation = validateCacheConfig(cacheConfig);

  return (
    <div className="space-y-4">
      {/* Cache Configuration Controls */}
      {onChangeCacheConfig && (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900">
                Educational CPU Cache Configuration
              </h3>
              <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                Simulated Write-Back + Write-Allocate policy. Does not mirror your physical CPU hardware counters.
              </p>
            </div>
            {validation.valid && (
              <span className="px-2.5 py-1 rounded bg-[#0D1117] light:bg-slate-100 border border-[#30363D] light:border-slate-200 text-[11px] font-mono text-cyan-400 light:text-cyan-700">
                {validation.normalized.mappingLabel} • {validation.normalized.numSets} sets
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Capacity</span>
              <select
                value={cacheConfig.capacityBytes}
                onChange={(e) =>
                  onChangeCacheConfig({ ...cacheConfig, capacityBytes: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono text-xs"
              >
                {[64, 128, 256, 512, 1024].map((v) => (
                  <option key={v} value={v}>
                    {v} B
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Line Size</span>
              <select
                value={cacheConfig.lineSizeBytes}
                onChange={(e) =>
                  onChangeCacheConfig({ ...cacheConfig, lineSizeBytes: Number(e.target.value) })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono text-xs"
              >
                {[8, 16, 32, 64].map((v) => (
                  <option key={v} value={v}>
                    {v} B
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Associativity</span>
              <select
                value={cacheConfig.associativity}
                onChange={(e) =>
                  onChangeCacheConfig({
                    ...cacheConfig,
                    associativity: e.target.value === 'full' ? 'full' : Number(e.target.value),
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono text-xs"
              >
                <option value={1}>Direct-Mapped (1-way)</option>
                <option value={2}>2-Way Set-Associative</option>
                <option value={4}>4-Way Set-Associative</option>
                <option value="full">Fully Associative</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Replacement</span>
              <select
                value={cacheConfig.replacementPolicy}
                onChange={(e) =>
                  onChangeCacheConfig({ ...cacheConfig, replacementPolicy: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono text-xs"
              >
                <option value="LRU">LRU (Least Recently Used)</option>
                <option value="FIFO">FIFO (First-In First-Out)</option>
              </select>
            </label>
          </div>

          {!validation.valid && (
            <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 light:text-amber-800">
              {validation.error}
            </div>
          )}
        </div>
      )}

      {!cacheSnapshot ? (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
          Cache simulation is unavailable for this configuration or algorithm.
        </div>
      ) : (
        <>
          {/* Summary metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
            <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3">
              <div className="text-[10px] text-[#8B949E] light:text-slate-600">ACCESSES</div>
              <div className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">{cacheSnapshot.metrics.accesses}</div>
            </div>
            <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3">
              <div className="text-[10px] text-[#8B949E] light:text-slate-600">HITS</div>
              <div className="text-sm font-bold text-emerald-400 light:text-emerald-700">{cacheSnapshot.metrics.hits}</div>
            </div>
            <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3">
              <div className="text-[10px] text-[#8B949E] light:text-slate-600">MISSES</div>
              <div className="text-sm font-bold text-amber-400 light:text-amber-700">{cacheSnapshot.metrics.misses}</div>
            </div>
            <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3">
              <div className="text-[10px] text-[#8B949E] light:text-slate-600">EVICTIONS</div>
              <div className="text-sm font-bold text-rose-400 light:text-rose-700">{cacheSnapshot.metrics.evictions}</div>
            </div>
            <div className="rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3">
              <div className="text-[10px] text-[#8B949E] light:text-slate-600">HIT RATE</div>
              <div className="text-sm font-bold text-cyan-400 light:text-cyan-700">
                {cacheSnapshot.metrics.accesses > 0 ? `${cacheSnapshot.metrics.hitRate}%` : 'N/A'}
              </div>
            </div>
          </div>

          {/* Last Access Breakdown */}
          {cacheSnapshot.lastAccess && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
                cacheSnapshot.lastAccess.hit
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 light:text-emerald-800'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300 light:text-amber-800'
              }`}
            >
              <span>
                Last access: <strong>{cacheSnapshot.lastAccess.hexAddress}</strong> ({cacheSnapshot.lastAccess.accessType.toUpperCase()}) →{' '}
                <strong>{cacheSnapshot.lastAccess.hit ? 'CACHE HIT' : 'CACHE MISS'}</strong>
                {cacheSnapshot.lastAccess.evicted ? ' (EVICTION)' : ''}
              </span>
              <span>
                Set {cacheSnapshot.lastAccess.setIndex} • Tag {cacheSnapshot.lastAccess.tag} • Offset {cacheSnapshot.lastAccess.offset}
              </span>
            </div>
          )}

          {/* Cache Sets Table */}
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2 overflow-x-auto">
            <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600">
              Cache Sets &amp; Lines ({cacheSnapshot.config.numSets} sets × {cacheSnapshot.config.associativity} ways, {cacheSnapshot.config.lineSizeBytes} B/line)
            </div>
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-[#30363D] light:border-slate-200 text-[11px] text-[#8B949E] light:text-slate-600">
                  <th className="py-1.5 pr-3">Set</th>
                  <th className="py-1.5">Ways (Valid / Tag / Line Base / Dirty)</th>
                </tr>
              </thead>
              <tbody>
                {cacheSnapshot.sets.slice(0, 16).map((set) => (
                  <tr key={set.setIndex} className="border-b border-[#30363D]/40 light:border-slate-100">
                    <td className="py-2 pr-3 font-bold text-[#8B949E] light:text-slate-700">S{set.setIndex}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {set.ways.map((way) => (
                          <span
                            key={way.wayIndex}
                            className={`px-2 py-1 rounded border text-[11px] ${
                              way.valid
                                ? 'border-cyan-500/35 bg-[#0D1117] light:bg-slate-50 text-[#E6EDF3] light:text-slate-900'
                                : 'border-dashed border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-500'
                            }`}
                          >
                            W{way.wayIndex}: {way.valid ? `${way.hexLineAddress} (T=${way.tag}${way.dirty ? ', D' : ''})` : 'Empty'}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
