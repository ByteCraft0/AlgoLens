/**
 * @file PointerHeapView.jsx
 * Visual pointer & heap explorer for linked lists, trees, and reference-based structures.
 * Displays stable simulated node addresses, stored values, pointer fields, NULL (0x0000),
 * and explicit C-pointer vs managed-reference educational disclosure.
 */

export function PointerHeapView({ pointerSnapshot, languageModelNote }) {
  if (!pointerSnapshot) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
        Pointer and heap-node tracking is not applicable to this contiguous algorithm.
      </div>
    );
  }

  const { nodes = [], namedPointers = [] } = pointerSnapshot;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-4 py-3 space-y-1">
        <h3 className="text-xs font-bold text-[#E6EDF3] light:text-slate-900">
          Simulated Pointer &amp; Heap Explorer
        </h3>
        <p className="text-[11px] text-[#8B949E] light:text-slate-600">
          {languageModelNote ||
            'Simulated C-like heap nodes keep stable addresses unless released. Java and Python expose managed object references rather than raw hexadecimal memory addresses.'}
        </p>
      </div>

      {/* Named Stack Pointers */}
      {namedPointers.length > 0 && (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-2">
          <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600">
            Active Pointer Variables
          </div>
          <div className="flex flex-wrap gap-2">
            {namedPointers.map((ptr) => (
              <div
                key={ptr.name}
                className={`px-3 py-1.5 rounded-lg border font-mono text-xs flex items-center gap-2 ${
                  ptr.isChanged
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200 light:bg-amber-50 light:text-amber-900'
                    : 'border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#E6EDF3] light:text-slate-900'
                }`}
              >
                <span className="font-bold">{ptr.name}</span>
                <span className="text-[#8B949E]">→</span>
                <span>{ptr.targetNodeId ? ptr.hexAddress : 'NULL (0x0000)'}</span>
                {ptr.isChanged && <span className="text-[10px] font-bold">[UPDATED]</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Heap Nodes */}
      {nodes.length === 0 ? (
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 text-xs text-[#8B949E] light:text-slate-600">
          No heap nodes allocated at this step.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {nodes.map((node) => (
            <div
              key={node.id}
              className={`rounded-xl border p-3.5 space-y-2 font-mono text-xs ${
                node.released
                  ? 'border-rose-500/40 bg-rose-500/10 opacity-75'
                  : node.isChanged
                    ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/40'
                    : 'border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#30363D]/60 light:border-slate-200 pb-1.5">
                <span className="font-bold text-cyan-400 light:text-cyan-700">{node.hexAddress}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0D1117] light:bg-slate-100 text-[#8B949E] light:text-slate-700">
                  {node.released ? 'FREED' : node.label}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#8B949E] light:text-slate-600">data:</span>
                <span className="font-bold text-[#E6EDF3] light:text-slate-900">{String(node.value)}</span>
              </div>

              <div className="space-y-1 pt-1 border-t border-[#30363D]/40 light:border-slate-100">
                {Object.entries(node.fields).map(([fieldName, ref]) => (
                  <div
                    key={fieldName}
                    className={`flex items-center justify-between text-[11px] px-1.5 py-0.5 rounded ${
                      ref.isChanged ? 'bg-amber-400/15 text-amber-300 light:text-amber-800 font-semibold' : ''
                    }`}
                  >
                    <span className="text-[#8B949E] light:text-slate-600">{fieldName}:</span>
                    <span className="text-[#E6EDF3] light:text-slate-900">
                      {ref.hexAddress} {ref.isChanged ? '[REASSIGNED]' : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
