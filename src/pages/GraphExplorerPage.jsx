/**
 * @file GraphExplorerPage.jsx
 * Filterable Explorer for all 20 Phase 05 Graph Algorithms.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, Scale, GitBranch } from 'lucide-react';
import { GRAPH_INDEX } from '../algorithms/graphs/graphIndex.js';

export default function GraphExplorerPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set(GRAPH_INDEX.map((item) => item.category));
    return ['All', ...Array.from(set)];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GRAPH_INDEX.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 text-[#E6EDF3]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30363D] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#58A6FF]">
            <GitBranch className="w-4 h-4" />
            <span>PHASE 05 • GRAPH STUDIO</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Graph Algorithms Explorer (20)</h1>
          <p className="text-sm text-[#8B949E] mt-1">
            Traversals, connectivity, cycles, topological ordering, shortest paths, MSTs, SCCs, bridges, and Union-Find.
          </p>
        </div>
        <Link
          to="/workspace/graphs/compare"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B22] border border-[#30363D] hover:border-[#58A6FF] text-xs font-mono shrink-0"
        >
          <Scale className="w-4 h-4 text-indigo-400" />
          Open Graph Comparison Lab
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search graph algorithms (e.g. Dijkstra, Tarjan, MST, Bipartite)..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#161B22] border border-[#30363D] text-xs font-mono"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border ${
                category === cat
                  ? 'bg-[#21262D] border-[#58A6FF] text-[#58A6FF]'
                  : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <Link
            key={item.id}
            to={`/workspace/graphs/${item.id}`}
            className="group rounded-xl border border-[#30363D] bg-[#161B22] p-4 hover:border-[#58A6FF] transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#8B949E]">
                <span>{item.category}</span>
                <span className="text-[#34D399]">{item.timeComplexity}</span>
              </div>
              <h2 className="text-base font-semibold mt-1 group-hover:text-[#58A6FF]">
                {item.name}
              </h2>
              <p className="text-xs text-[#8B949E] mt-1.5 leading-relaxed">
                {item.description}
              </p>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[#58A6FF] pt-2 border-t border-[#21262D]">
              <span>Launch in Graph Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
