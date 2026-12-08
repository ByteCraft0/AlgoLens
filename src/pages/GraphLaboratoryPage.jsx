/**
 * @file GraphLaboratoryPage.jsx
 * Side-by-Side Graph Algorithm Comparison Laboratory.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale, ArrowLeft } from 'lucide-react';
import { GRAPH_INDEX } from '../algorithms/graphs/graphIndex.js';
import { GraphAlgorithmId } from '../algorithms/graphs/contracts.js';
import { GRAPH_PRESETS, createPresetGraph } from '../algorithms/graphs/graphModel.js';
import { runGraphAlgorithm } from '../algorithms/graphs/operations.js';

const COMPARISON_PAIRS = [
  {
    label: 'BFS vs DFS (Traversal)',
    left: GraphAlgorithmId.BFS,
    right: GraphAlgorithmId.DFS,
    preset: 'undirected-unweighted',
  },
  {
    label: 'Dijkstra vs Bellman-Ford (Shortest Path)',
    left: GraphAlgorithmId.DIJKSTRA,
    right: GraphAlgorithmId.BELLMAN_FORD,
    preset: 'weighted-undirected',
  },
  {
    label: 'Prim vs Kruskal (Minimum Spanning Tree)',
    left: GraphAlgorithmId.PRIM,
    right: GraphAlgorithmId.KRUSKAL,
    preset: 'weighted-undirected',
  },
  {
    label: 'Kosaraju vs Tarjan (SCC)',
    left: GraphAlgorithmId.KOSARAJU,
    right: GraphAlgorithmId.TARJAN_SCC,
    preset: 'directed-scc',
  },
  {
    label: "Kahn vs DFS (Topological Sort)",
    left: GraphAlgorithmId.TOPO_KAHN,
    right: GraphAlgorithmId.TOPO_DFS,
    preset: 'dag-weighted',
  },
];

export default function GraphLaboratoryPage() {
  const [leftId, setLeftId] = useState(GraphAlgorithmId.PRIM);
  const [rightId, setRightId] = useState(GraphAlgorithmId.KRUSKAL);
  const [presetId, setPresetId] = useState('weighted-undirected');

  const graph = useMemo(() => createPresetGraph(presetId), [presetId]);
  const leftRes = useMemo(() => runGraphAlgorithm(leftId, graph, { source: graph.vertices[0] }), [leftId, graph]);
  const rightRes = useMemo(() => runGraphAlgorithm(rightId, graph, { source: graph.vertices[0] }), [rightId, graph]);

  const applyPair = (pair) => {
    setLeftId(pair.left);
    setRightId(pair.right);
    setPresetId(pair.preset);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 text-[#E6EDF3]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30363D] pb-4">
        <div>
          <Link
            to="/workspace/graphs/explorer"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8B949E] hover:text-[#58A6FF]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Graph Explorer
          </Link>
          <h1 className="text-2xl font-bold mt-1 flex items-center gap-2">
            <Scale className="w-6 h-6 text-indigo-400" />
            Graph Comparison Laboratory
          </h1>
          <p className="text-sm text-[#8B949E] mt-1">
            Compare two graph algorithms side-by-side on identical graph topologies and edge weights.
          </p>
        </div>

        <select
          aria-label="Graph preset"
          value={presetId}
          onChange={(e) => setPresetId(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#161B22] border border-[#30363D] text-xs font-mono"
        >
          {Object.values(GRAPH_PRESETS).map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2">
        {COMPARISON_PAIRS.map((pair) => (
          <button
            key={pair.label}
            type="button"
            onClick={() => applyPair(pair)}
            className="px-3 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] hover:border-[#58A6FF] text-xs font-mono"
          >
            {pair.label}
          </button>
        ))}
      </div>

      {/* Side-by-side Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { label: 'Algorithm A', id: leftId, setId: setLeftId, res: leftRes },
          { label: 'Algorithm B', id: rightId, setId: setRightId, res: rightRes },
        ].map((panel) => {
          const meta = GRAPH_INDEX.find((x) => x.id === panel.id);
          return (
            <div key={panel.label} className="rounded-xl border border-[#30363D] bg-[#161B22] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#8B949E]">{panel.label}</span>
                <select
                  value={panel.id}
                  onChange={(e) => panel.setId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-mono"
                >
                  {GRAPH_INDEX.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-[#0D1117] border border-[#21262D]">
                  <div className="text-[#8B949E]">Time Complexity</div>
                  <div className="text-[#34D399] font-semibold mt-0.5">{meta?.timeComplexity}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0D1117] border border-[#21262D]">
                  <div className="text-[#8B949E]">Execution Frames</div>
                  <div className="text-[#58A6FF] font-semibold mt-0.5">{panel.res.frames.length}</div>
                </div>
              </div>

              {!panel.res.compatible ? (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-amber-200">
                  Incompatible: {panel.res.reason}
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#0D1117] border border-[#21262D] text-xs font-mono space-y-1.5">
                  <div className="text-[#8B949E]">Result Summary</div>
                  <pre className="text-[11px] overflow-x-auto text-[#E6EDF3]">
                    {JSON.stringify(panel.res.summary, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
