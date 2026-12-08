/**
 * @file AdvancedLaboratoryPage.jsx
 * Phase 06 Comparison Laboratory:
 * Fibonacci (Recursion vs Memoization vs Tabulation), LCS vs Edit Distance, Fractional vs 0/1 Knapsack, Coin Change Min vs Count.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Scale } from 'lucide-react';
import { AdvancedAlgorithmId } from '../algorithms/advanced/contracts.js';
import { runAdvancedAlgorithm } from '../algorithms/advanced/operations.js';

const LAB_GROUPS = [
  {
    id: 'fibonacci',
    label: 'Fibonacci: Naive Recursion vs Memoization vs Tabulation',
    note: 'Compares exact call counts and cache hits on the same n.',
    entries: [
      { title: 'Naive Recursion', id: AdvancedAlgorithmId.FIB_RECURSION, input: { n: 8 } },
      { title: 'DP Memoization', id: AdvancedAlgorithmId.FIB_DP, input: { n: 8, strategy: 'memoization' } },
      { title: 'DP Tabulation', id: AdvancedAlgorithmId.FIB_DP, input: { n: 8, strategy: 'tabulation' } },
    ],
  },
  {
    id: 'strings',
    label: 'Compatible Strings: LCS vs Edit Distance',
    note: 'Both share strings ("HORSE", "ROS") with distinct objectives (longest common subsequence vs minimum edit operations).',
    entries: [
      { title: 'Longest Common Subsequence', id: AdvancedAlgorithmId.LCS, input: { strA: 'HORSE', strB: 'ROS' } },
      { title: 'Edit Distance (Levenshtein)', id: AdvancedAlgorithmId.EDIT_DISTANCE, input: { strA: 'HORSE', strB: 'ROS' } },
    ],
  },
  {
    id: 'knapsack',
    label: 'Knapsack: Fractional (Greedy) vs 0/1 (DP)',
    note: 'Fractional Knapsack allows splitting items; 0/1 Knapsack requires whole items.',
    entries: [
      {
        title: 'Fractional Knapsack (Greedy)',
        id: AdvancedAlgorithmId.FRACTIONAL_KNAPSACK,
        input: { capacity: 7, items: [{ id: 'I1', weight: 1, value: 1 }, { id: 'I2', weight: 3, value: 4 }, { id: 'I3', weight: 4, value: 5 }, { id: 'I4', weight: 5, value: 7 }] },
      },
      {
        title: '0/1 Knapsack (DP)',
        id: AdvancedAlgorithmId.ZERO_ONE_KNAPSACK,
        input: { capacity: 7, items: [{ id: 'I1', weight: 1, value: 1 }, { id: 'I2', weight: 3, value: 4 }, { id: 'I3', weight: 4, value: 5 }, { id: 'I4', weight: 5, value: 7 }] },
      },
    ],
  },
  {
    id: 'coin-change',
    label: 'Coin Change: Minimum Coins vs Count Ways',
    note: 'Shares denominations [1, 2, 5] and target 5 to contrast optimization vs combinatorics.',
    entries: [
      { title: 'Coin Change — Minimum Coins', id: AdvancedAlgorithmId.COIN_CHANGE_MIN, input: { coins: [1, 2, 5], amount: 5 } },
      { title: 'Coin Change — Count Ways', id: AdvancedAlgorithmId.COIN_CHANGE_COUNT, input: { coins: [1, 2, 5], amount: 5 } },
    ],
  },
];

export default function AdvancedLaboratoryPage() {
  const [groupId, setGroupId] = useState('fibonacci');
  const activeGroup = LAB_GROUPS.find((g) => g.id === groupId) || LAB_GROUPS[0];

  const results = useMemo(
    () => activeGroup.entries.map((e) => ({ ...e, res: runAdvancedAlgorithm(e.id, e.input) })),
    [activeGroup]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 text-[#E6EDF3]">
      <div className="border-b border-[#30363D] pb-4">
        <Link
          to="/workspace/advanced/explorer"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8B949E] hover:text-[#58A6FF]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Advanced Explorer
        </Link>
        <h1 className="text-2xl font-bold mt-1 flex items-center gap-2">
          <Scale className="w-6 h-6 text-indigo-400" />
          Advanced Algorithms Comparison Laboratory
        </h1>
        <p className="text-sm text-[#8B949E] mt-1">{activeGroup.note}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {LAB_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGroupId(g.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono border ${
              groupId === g.id
                ? 'bg-[#21262D] border-[#58A6FF] text-[#58A6FF]'
                : 'bg-[#161B22] border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-1 gap-5 ${results.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {results.map((item) => (
          <div key={item.title} className="rounded-xl border border-[#30363D] bg-[#161B22] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{item.title}</h2>
              <span className="text-xs font-mono text-[#58A6FF]">
                {item.res.frames.length} frames
              </span>
            </div>
            <pre className="p-3 rounded-lg bg-[#0D1117] border border-[#21262D] text-[11px] font-mono overflow-x-auto max-h-72">
              {JSON.stringify(item.res.summary, null, 2)}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
