import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, GitCompare, ArrowRight, Layers } from 'lucide-react';
import { DS_CATALOGUE } from '../algorithms/dataStructures/catalogue.js';

const CATEGORIES = ['All', ...Array.from(new Set(DS_CATALOGUE.map((item) => item.category)))];

export function DataStructuresExplorerPage() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DS_CATALOGUE.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#30363D] light:border-[#D0D7DE] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
            <Layers className="w-4 h-4" />
            <span>Phase 03 · Pointer-Based & Linear Data Structures</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] light:text-[#1F2328]">
            Data Structures Explorer ({DS_CATALOGUE.length})
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-[#656D76]">
            Interactive node-and-pointer visualizations, simulated memory inspector, and 5-language native implementations.
          </p>
        </div>

        <Link
          to="/workspace/data-structures/compare"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-medium transition-colors"
        >
          <GitCompare className="w-4 h-4" />
          <span>Data Structure Laboratory</span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search linked lists, stacks, queues, deques, Floyd..."
            aria-label="Search data structures"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white text-sm outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-[#161B22] light:bg-white border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:border-indigo-500/50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <Link
            key={item.id}
            to={`/workspace/data-structures/${item.id}`}
            className="group rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white p-4 hover:border-indigo-500 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  {item.category}
                </span>
                <span className="text-[10px] font-mono text-[#8B949E]">{item.complexity.time}</span>
              </div>
              <h2 className="text-sm font-bold text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                {item.name}
              </h2>
              <p className="text-xs text-[#8B949E] light:text-[#656D76] line-clamp-2">
                {item.description}
              </p>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-indigo-400 pt-2 border-t border-[#30363D]/40">
              <span>Space: {item.complexity.space}</span>
              <span className="inline-flex items-center gap-1">
                <span>Open</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
