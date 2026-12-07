import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play, GitCompare } from 'lucide-react';
import { DSOperationType } from '../algorithms/dataStructures/contracts.js';
import { runOperationSequence } from '../algorithms/dataStructures/operations.js';
import { getDataStructureById } from '../algorithms/dataStructures/catalogue.js';

const COMPARISON_SCENARIOS = [
  {
    id: 'stack-storage',
    label: 'Stack Storage: Array Stack vs Linked Stack',
    participants: ['array-stack', 'linked-stack'],
    capacity: 4,
    notes: 'Array stack has fixed capacity (overflow at 4); linked stack allocates nodes dynamically.',
    operations: [
      { type: DSOperationType.PUSH, value: 10 },
      { type: DSOperationType.PUSH, value: 20 },
      { type: DSOperationType.PUSH, value: 30 },
      { type: DSOperationType.POP },
      { type: DSOperationType.PUSH, value: 40 },
      { type: DSOperationType.PEEK },
    ],
  },
  {
    id: 'queue-storage',
    label: 'Queue Storage: Linear vs Circular vs Linked vs Two-Stack',
    participants: ['array-queue', 'circular-queue', 'linked-queue', 'queue-using-stacks'],
    capacity: 3,
    notes: 'Linear array queue cannot reuse freed front slots; circular queue wraps modularly; two-stack queue transfers on demand.',
    operations: [
      { type: DSOperationType.ENQUEUE, value: 1 },
      { type: DSOperationType.ENQUEUE, value: 2 },
      { type: DSOperationType.ENQUEUE, value: 3 },
      { type: DSOperationType.DEQUEUE },
      { type: DSOperationType.ENQUEUE, value: 4 },
      { type: DSOperationType.DEQUEUE },
    ],
  },
  {
    id: 'deque-storage',
    label: 'Deque Storage: Array Deque vs Linked Deque',
    participants: ['array-deque', 'linked-deque'],
    capacity: 4,
    notes: 'Both achieve O(1) endpoint operations; array deque uses modular indexing while linked deque updates prev/next pointers.',
    operations: [
      { type: DSOperationType.INSERT_FRONT, value: 10 },
      { type: DSOperationType.INSERT_REAR, value: 20 },
      { type: DSOperationType.INSERT_FRONT, value: 5 },
      { type: DSOperationType.DELETE_REAR },
      { type: DSOperationType.PEEK_FRONT },
    ],
  },
];

export function DataStructureLaboratoryPage() {
  const [scenarioId, setScenarioId] = useState(COMPARISON_SCENARIOS[0].id);
  const scenario = COMPARISON_SCENARIOS.find((s) => s.id === scenarioId) || COMPARISON_SCENARIOS[0];
  const [selectedIds, setSelectedIds] = useState(scenario.participants.slice(0, 3));
  const [outcomes, setOutcomes] = useState(null);

  const handleSelectScenario = (nextId) => {
    const next = COMPARISON_SCENARIOS.find((s) => s.id === nextId);
    setScenarioId(nextId);
    setSelectedIds(next.participants.slice(0, 3));
    setOutcomes(null);
  };

  const handleRunComparison = () => {
    const active = selectedIds.slice(0, 3);
    const nextOutcomes = active.map((id) => {
      const res = runOperationSequence(id, scenario.operations, { values: [], capacity: scenario.capacity });
      return { id, meta: getDataStructureById(id), ...res };
    });
    setOutcomes(nextOutcomes);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#30363D] light:border-[#D0D7DE] pb-4">
        <div className="space-y-1">
          <Link to="/workspace/data-structures/explorer" className="inline-flex items-center gap-1 text-xs font-mono text-[#8B949E] hover:text-indigo-400">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Explorer</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-[#E6EDF3] light:text-[#1F2328] flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-cyan-400" />
            <span>Data Structure Laboratory</span>
          </h1>
          <p className="text-xs text-[#8B949E]">
            Compare up to 3 compatible structures on equivalent operation sequences using algorithmic operation counts.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {COMPARISON_SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelectScenario(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                s.id === scenarioId
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:border-indigo-500'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#8B949E]">{scenario.notes}</p>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono text-[#8B949E]">Participants (1–3):</span>
          {scenario.participants.map((pid) => {
            const checked = selectedIds.includes(pid);
            const pMeta = getDataStructureById(pid);
            return (
              <label key={pid} className="inline-flex items-center gap-1.5 text-xs font-mono cursor-pointer">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    if (checked && selectedIds.length > 1) {
                      setSelectedIds(selectedIds.filter((x) => x !== pid));
                    } else if (!checked && selectedIds.length < 3) {
                      setSelectedIds([...selectedIds, pid]);
                    }
                  }}
                />
                <span>{pMeta?.name || pid}</span>
              </label>
            );
          })}

          <button
            type="button"
            onClick={handleRunComparison}
            className="ml-auto inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-medium"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Run Sequence ({scenario.operations.length} ops)</span>
          </button>
        </div>
      </div>

      {outcomes && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {outcomes.map((item) => (
            <div key={item.id} className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#E6EDF3] light:text-[#1F2328]">{item.meta?.name}</h2>
                <span className="text-[10px] font-mono text-cyan-400">{item.meta?.complexity.time}</span>
              </div>
              <div className="text-xs font-mono text-[#8B949E]">
                Operations accepted: {item.results.filter((r) => r.ok).length}/{item.results.length}
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                {Object.entries(item.totalStats)
                  .filter(([, v]) => v > 0)
                  .map(([k, v]) => (
                    <span key={k} className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
                      {k}: <strong>{v}</strong>
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
