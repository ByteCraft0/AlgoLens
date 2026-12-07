import { useState } from 'react';
import { ChevronDown, ChevronRight, Cpu } from 'lucide-react';

export function MemoryInspectorPanel({ frame }) {
  const [collapsed, setCollapsed] = useState(false);
  const snapshot = frame?.snapshot;
  if (!snapshot || snapshot.arrayState || snapshot.twoStackState || snapshot.expressionState) {
    return null;
  }

  const changedIds = new Set((snapshot.memoryChanges || []).map((c) => c.nodeId));

  return (
    <div className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-mono font-semibold text-[#E6EDF3] light:text-[#1F2328] hover:bg-[#1C2128] light:hover:bg-[#F6F8FA] transition-colors"
      >
        <span className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span>Simulated Memory Inspector ({snapshot.nodes.length} records)</span>
        </span>
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {!collapsed && (
        <div className="p-3 border-t border-[#30363D] light:border-[#D0D7DE] space-y-2.5">
          <div className="flex flex-wrap gap-4 text-[11px] font-mono text-[#8B949E]">
            <span>Active Nodes: {snapshot.size}</span>
            <span>Head: {snapshot.headAddress}</span>
            <span>Tail: {snapshot.tailAddress}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-[#30363D] light:border-[#D0D7DE] text-[#8B949E]">
                  <th className="py-1.5 pr-3">Sim Addr</th>
                  <th className="py-1.5 pr-3">Node ID</th>
                  <th className="py-1.5 pr-3">Value</th>
                  <th className="py-1.5 pr-3">Next</th>
                  <th className="py-1.5 pr-3">Prev</th>
                  <th className="py-1.5">State</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.nodes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-3 text-center text-[#8B949E]">
                      No allocated nodes.
                    </td>
                  </tr>
                ) : (
                  snapshot.nodes.map((n) => {
                    const isChanged = changedIds.has(n.id);
                    return (
                      <tr
                        key={n.id}
                        className={`border-b border-[#30363D]/40 light:border-[#D0D7DE]/60 ${
                          isChanged ? 'bg-indigo-500/10' : ''
                        }`}
                      >
                        <td className="py-1.5 pr-3 text-cyan-400">{n.address}</td>
                        <td className="py-1.5 pr-3">{n.id}</td>
                        <td className="py-1.5 pr-3 font-bold">{n.value}</td>
                        <td className="py-1.5 pr-3 text-[#8B949E]">{n.nextAddress}</td>
                        <td className="py-1.5 pr-3 text-[#8B949E]">{n.prevAddress}</td>
                        <td className="py-1.5 uppercase text-[10px]">
                          {n.deleted ? 'freed' : n.detached ? 'detached' : n.state}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-[#8B949E] leading-relaxed">
            Addresses (0x1010+) are deterministic educational simulations, not real OS addresses.
            In C/C++, deleted nodes are explicitly freed/destroyed; in JavaScript, Python, and Java,
            unreachable nodes become eligible for garbage collection rather than immediate physical deallocation.
          </p>
        </div>
      )}
    </div>
  );
}
