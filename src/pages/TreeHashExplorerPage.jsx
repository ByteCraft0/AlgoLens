/**
 * @file TreeHashExplorerPage.jsx
 * Explorer for all 25 Phase 04 Tree and Hashing curriculum entries.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitFork, Hash, Search, GitCompare, ArrowRight } from 'lucide-react';
import { TREE_HASH_INDEX } from '../algorithms/trees/treeIndex.js';

const CATEGORIES = [
  'All',
  'Binary Trees',
  'Binary Search Trees',
  'AVL Trees',
  'Red-Black Trees',
  'Heaps',
  'Tries',
  'Advanced Trees',
  'Hashing',
];

export function TreeHashExplorerPage({ defaultGroup = 'all' }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(defaultGroup === 'hashing' ? 'Hashing' : 'All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TREE_HASH_INDEX.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 uppercase tracking-wider">
            <GitFork className="w-4 h-4" />
            <span>Phase 04 • Trees &amp; Hashing Studio</span>
          </div>
          <h1 className="text-2xl font-bold text-[#E6EDF3] light:text-[#1F2328] mt-1">
            Trees &amp; Hashing Explorer (25)
          </h1>
          <p className="text-sm text-[#8B949E] mt-1">
            Unified interactive tree workspace, self-balancing rotations, prefix tries, range-query trees, and hash tables.
          </p>
        </div>
        <Link
          to="/workspace/trees/laboratory"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-500/15 text-indigo-300 light:text-indigo-700 border border-indigo-500/30 hover:bg-indigo-500/25 text-xs font-medium transition-colors"
        >
          <GitCompare className="w-4 h-4" />
          <span>Open Comparison Laboratory</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#8B949E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search trees, rotations, heaps, tries, hashing..."
            aria-label="Search trees and hashing"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white text-xs text-[#E6EDF3] light:text-[#1F2328] focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-indigo-500 text-white'
                  : 'bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const isHash = item.group === 'hashing';
          const targetPath = isHash ? `/workspace/hashing/${item.slug}` : `/workspace/trees/${item.slug}`;
          return (
            <Link
              key={item.id}
              to={targetPath}
              className="group p-4 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white hover:border-indigo-500/60 transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    {isHash ? <Hash className="w-3 h-3" /> : <GitFork className="w-3 h-3" />}
                    {item.category}
                  </span>
                  <span className="text-[10px] font-mono text-[#8B949E]">{item.timeComplexity}</span>
                </div>
                <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  {item.name}
                </h2>
                <p className="text-xs text-[#8B949E] mt-1 line-clamp-2">{item.description}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#30363D]/60 light:border-[#D0D7DE]/60 text-[11px] font-mono text-indigo-400">
                <span>Launch Studio</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
