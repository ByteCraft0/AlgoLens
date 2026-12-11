import { useMemo, useState } from 'react';
import { Network, Plus, Trash2 } from 'lucide-react';
import {
  ConsistentHashRing,
  HASH_RING_PRESETS,
  RING_MODULO,
  compareRedistribution,
  generateBoundedKeys,
} from '../../systems/consistentHashing.js';
import { SystemsLabShell } from '../../components/systems/SystemsLabShell.jsx';

export default function ConsistentHashingLabPage() {
  const defaultPreset = HASH_RING_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState(defaultPreset.id);
  const [beforeServers, setBeforeServers] = useState(defaultPreset.beforeServers);
  const [afterServers, setAfterServers] = useState(defaultPreset.afterServers);
  const [virtualNodes, setVirtualNodes] = useState(defaultPreset.virtualNodes);
  const [keyCount, setKeyCount] = useState(defaultPreset.keyCount);
  const [newServerName, setNewServerName] = useState('');
  const [lookupKey, setLookupKey] = useState('user:7');
  const [viewStage, setViewStage] = useState('after'); // 'before' | 'after'

  const keys = useMemo(() => generateBoundedKeys(keyCount, 'user'), [keyCount]);

  const comparison = useMemo(
    () =>
      compareRedistribution({
        keys,
        beforeServers,
        afterServers,
        virtualNodes,
      }),
    [keys, beforeServers, afterServers, virtualNodes]
  );

  const activeRing = useMemo(() => {
    const r = new ConsistentHashRing(virtualNodes);
    const list = viewStage === 'before' ? beforeServers : afterServers;
    for (const s of list) r.addServer(s);
    return r;
  }, [viewStage, beforeServers, afterServers, virtualNodes]);

  const activeAnalysis =
    viewStage === 'before'
      ? comparison.consistentHashing.before
      : comparison.consistentHashing.after;

  const lookupResult = useMemo(() => activeRing.assignKey(lookupKey), [activeRing, lookupKey]);

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setBeforeServers([...preset.beforeServers]);
    setAfterServers([...preset.afterServers]);
    setVirtualNodes(preset.virtualNodes);
    setKeyCount(preset.keyCount);
    setViewStage('after');
  };

  const handleAddServer = (e) => {
    e.preventDefault();
    const id = newServerName.trim();
    if (!id || afterServers.includes(id)) return;
    setAfterServers((prev) => [...prev, id]);
    setNewServerName('');
  };

  const handleRemoveServer = (id) => {
    setAfterServers((prev) => prev.filter((s) => s !== id));
  };

  const telemetry = [
    { label: 'Total Keys', value: comparison.totalKeys },
    { label: 'Active Servers', value: activeAnalysis.serverCount },
    { label: 'Virtual Nodes', value: activeAnalysis.vnodeCount },
    {
      label: 'Ring Remapped',
      value: `${comparison.consistentHashing.movedPercent}% (${comparison.consistentHashing.movedCount})`,
    },
    {
      label: 'Modulo Remapped',
      value: `${comparison.moduloHashing.movedPercent}% (${comparison.moduloHashing.movedCount})`,
    },
    {
      label: 'Load Min / Max / σ',
      value: `${activeAnalysis.minLoad} / ${activeAnalysis.maxLoad} / ${activeAnalysis.stdDev}`,
    },
  ];

  // SVG Ring Coordinates
  const cx = 140;
  const cy = 140;
  const radius = 105;
  const polar = (hashVal, rOffset = 0) => {
    const angle = (hashVal / RING_MODULO) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + (radius + rOffset) * Math.cos(angle),
      y: cy + (radius + rOffset) * Math.sin(angle),
    };
  };

  return (
    <SystemsLabShell
      title="Distributed Consistent Hashing Ring"
      subtitle="Explore clockwise successor assignment, virtual nodes, load distribution, and key redistribution compared against modulo hashing."
      icon={Network}
      accentClass="text-amber-400 light:text-amber-700"
      algorithmId="sys-consistent-hashing"
      relatedWorkspaceLink={{ label: 'Open Hashing Workspace →', to: '/workspace/hashing/hash-linear-probing' }}
      presets={HASH_RING_PRESETS}
      activePresetId={activePresetId}
      onSelectPreset={handleSelectPreset}
      onReset={() => handleSelectPreset(defaultPreset)}
      telemetry={telemetry}
      complexityNote="Consistent hashing maps servers (with V virtual nodes each) and keys onto a 32-bit ring [0, 2³² - 1]. Clockwise lookup via binary search takes O(log(S·V)). Adding or removing 1 of S servers remaps ~1/S of keys instead of ~(S-1)/S under modulo hashing. Note: this is a simulation of partitioning logic, not a production distributed database."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Ring Visualization */}
        <div className="lg:col-span-6 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-4 flex flex-col items-center space-y-3">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex gap-1.5">
              {['before', 'after'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setViewStage(st)}
                  className={`px-3 py-1 rounded-lg border font-mono capitalize ${
                    viewStage === st
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                      : 'border-[#30363D] light:border-slate-300 text-[#8B949E]'
                  }`}
                >
                  {st} State
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#8B949E]">
              {activeRing.ring.length} ring points
            </span>
          </div>

          <svg viewBox="0 0 280 280" className="w-64 h-64 sm:w-72 sm:h-72">
            <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#30363D" strokeWidth="2" />
            {/* Keys */}
            {activeAnalysis.assignments.map((a) => {
              const pt = polar(a.keyHash, -12);
              const srvColor = a.serverId ? activeRing.servers.get(a.serverId)?.color || '#94A3B8' : '#64748B';
              return <circle key={a.key} cx={pt.x} cy={pt.y} r="3" fill={srvColor} opacity="0.8" />;
            })}
            {/* Virtual Nodes */}
            {activeRing.ring.map((vn) => {
              const pt = polar(vn.hash, 0);
              const srvColor = activeRing.servers.get(vn.serverId)?.color || '#22D3EE';
              return (
                <g key={vn.vnodeId}>
                  <circle cx={pt.x} cy={pt.y} r="5.5" fill={srvColor} stroke="#010409" strokeWidth="1.5" />
                </g>
              );
            })}
            <text x={cx} y={cy - 4} textAnchor="middle" fill="#8B949E" fontSize="11" fontFamily="monospace">
              {activeAnalysis.serverCount === 0 ? 'NO SERVERS' : `${activeAnalysis.serverCount} SERVERS`}
            </text>
            <text x={cx} y={cy + 14} textAnchor="middle" fill="#E6EDF3" fontSize="10" fontFamily="monospace">
              {activeAnalysis.totalKeys} keys
            </text>
          </svg>

          {/* Key Lookup Inspector */}
          <div className="w-full flex flex-wrap items-center gap-2 pt-2 border-t border-[#212830] light:border-slate-200 text-xs font-mono">
            <label htmlFor="ring-key-lookup" className="text-[#8B949E]">Lookup Key:</label>
            <input
              id="ring-key-lookup"
              type="text"
              value={lookupKey}
              onChange={(e) => setLookupKey(e.target.value)}
              className="w-28 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900"
            />
            <span className="text-cyan-400 light:text-cyan-700">
              {lookupResult
                ? `→ ${lookupResult.serverId} (${lookupResult.vnodeId}${lookupResult.wrappedAround ? ', wraparound' : ''})`
                : '→ Unassigned (0 active servers)'}
            </span>
          </div>
        </div>

        {/* Controls & Distribution Breakdown */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <label className="space-y-1">
                <span className="text-[#8B949E]">Virtual Nodes / Server: {virtualNodes}</span>
                <input
                  type="range"
                  min={1}
                  max={32}
                  value={virtualNodes}
                  onChange={(e) => setVirtualNodes(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#8B949E]">Bounded Key Count: {keyCount}</span>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={5}
                  value={keyCount}
                  onChange={(e) => setKeyCount(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>
            </div>

            <form onSubmit={handleAddServer} className="flex gap-2">
              <input
                type="text"
                value={newServerName}
                onChange={(e) => setNewServerName(e.target.value)}
                placeholder="Add server to After state (e.g. node-e)..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 text-[#010409] text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>

            {/* Server Load Bars */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-mono uppercase text-[#8B949E]">
                Server Ownership &amp; Key Load ({viewStage} state)
              </div>
              {Object.keys(activeAnalysis.perServerCount).length === 0 ? (
                <div className="text-xs text-amber-400">No servers active — keys are unassigned.</div>
              ) : (
                Object.entries(activeAnalysis.perServerCount).map(([srv, count]) => {
                  const pct = activeAnalysis.totalKeys > 0 ? Math.round((count / activeAnalysis.totalKeys) * 100) : 0;
                  const ownPct = activeAnalysis.ownershipPercent[srv] ?? 0;
                  const color = activeRing.servers.get(srv)?.color || '#22D3EE';
                  return (
                    <div key={srv} className="space-y-1 text-xs font-mono">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-[#E6EDF3] light:text-slate-900">
                          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: color }} />
                          {srv}
                        </span>
                        <span className="flex items-center gap-3 text-[#8B949E]">
                          <span>{count} keys ({pct}%) · {ownPct}% ring</span>
                          {viewStage === 'after' && (
                            <button
                              type="button"
                              aria-label={`Remove ${srv}`}
                              onClick={() => handleRemoveServer(srv)}
                              className="hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#212830] light:bg-slate-200 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </SystemsLabShell>
  );
}
