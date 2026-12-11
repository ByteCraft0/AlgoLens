import { useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import {
  LRU_PRESETS,
  parseWorkloadSequence,
  runCacheWorkloadComparison,
} from '../../systems/lruCacheSim.js';
import { SystemsLabShell } from '../../components/systems/SystemsLabShell.jsx';
import { PlaybackControls } from '../../components/controls/PlaybackControls.jsx';

export default function LruCacheLabPage() {
  const defaultPreset = LRU_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState(defaultPreset.id);
  const [capacity, setCapacity] = useState(defaultPreset.capacity);
  const [sequenceText, setSequenceText] = useState(defaultPreset.sequence);
  const [stepIndex, setStepIndex] = useState(0);

  const ops = useMemo(() => parseWorkloadSequence(sequenceText), [sequenceText]);
  const simResult = useMemo(
    () => runCacheWorkloadComparison(capacity, ops),
    [capacity, ops]
  );

  const steps = simResult.steps;
  const clampedStep = steps.length > 0 ? Math.min(stepIndex, steps.length - 1) : 0;
  const activeStep = steps[clampedStep] || null;
  const activeSnapshot = activeStep?.snapshot || {
    capacity,
    occupancy: 0,
    listOrder: [],
    hashEntries: [],
    telemetry: {
      hits: 0,
      misses: 0,
      evictions: 0,
      occupancy: 0,
      hitRate: null,
      operations: 0,
      recencyChanges: 0,
    },
  };
  const fifoTel = activeStep?.fifoTelemetry || {
    hits: 0,
    misses: 0,
    evictions: 0,
    hitRate: null,
    order: [],
  };

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setCapacity(preset.capacity);
    setSequenceText(preset.sequence);
    setStepIndex(0);
  };

  const telemetry = [
    { label: 'Hits', value: activeSnapshot.telemetry.hits },
    { label: 'Misses', value: activeSnapshot.telemetry.misses },
    { label: 'Evictions', value: activeSnapshot.telemetry.evictions },
    {
      label: 'Occupancy',
      value: `${activeSnapshot.telemetry.occupancy}/${capacity}`,
    },
    {
      label: 'LRU Hit Rate',
      value: activeSnapshot.telemetry.hitRate === null ? 'N/A' : `${activeSnapshot.telemetry.hitRate}%`,
    },
    {
      label: 'FIFO Hit Rate',
      value: fifoTel.hitRate === null ? 'N/A' : `${fifoTel.hitRate}%`,
    },
  ];

  return (
    <SystemsLabShell
      title="LRU Cache & Memory Management"
      subtitle="Application-level O(1) LRU cache combining a hash map and doubly linked list, compared side-by-side against FIFO eviction."
      icon={Layers}
      accentClass="text-indigo-400 light:text-indigo-700"
      algorithmId="sys-lru-cache"
      relatedWorkspaceLink={{ label: 'Open Doubly Linked List Workspace →', to: '/workspace/data-structures/doubly-linked-list-insertion' }}
      presets={LRU_PRESETS}
      activePresetId={activePresetId}
      onSelectPreset={handleSelectPreset}
      onReset={() => handleSelectPreset(defaultPreset)}
      telemetry={telemetry}
      complexityNote="Expected O(1) get and put assume a uniform hash map for key-to-node lookup plus O(1) doubly linked list unlinking/head-insertion. Memory overhead includes prev/next pointers per node and hash table buckets. Distinct from P03's hardware set-associative CPU cache."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Workload & Capacity Controls */}
        <div className="lg:col-span-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <label className="block space-y-1 text-xs font-mono">
            <span className="text-[#8B949E]">Cache Capacity: {capacity}</span>
            <input
              type="range"
              min={0}
              max={10}
              value={capacity}
              onChange={(e) => {
                setCapacity(Number(e.target.value));
                setStepIndex(0);
              }}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="block space-y-1 text-xs font-mono">
            <span className="text-[#8B949E]">Operation Sequence (PUT k [v], GET k):</span>
            <textarea
              rows={4}
              value={sequenceText}
              onChange={(e) => {
                setSequenceText(e.target.value);
                setStepIndex(0);
              }}
              className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 p-2 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
            />
          </label>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSequenceText((prev) => (prev ? `${prev}, GET A` : 'GET A'));
                setStepIndex(ops.length);
              }}
              className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 text-xs font-mono text-cyan-300 light:text-cyan-800"
            >
              + GET A
            </button>
            <button
              type="button"
              onClick={() => {
                const nextKey = `K${(ops.length % 9) + 1}`;
                setSequenceText((prev) => (prev ? `${prev}, PUT ${nextKey}` : `PUT ${nextKey}`));
                setStepIndex(ops.length);
              }}
              className="px-2.5 py-1 rounded border border-[#30363D] light:border-slate-300 text-xs font-mono text-emerald-300 light:text-emerald-800"
            >
              + PUT K
            </button>
          </div>
        </div>

        {/* Visualization: Doubly Linked List + Hash Map + FIFO Comparison */}
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#212830] light:border-slate-200 pb-2 text-xs font-mono">
              <span className="text-[#E6EDF3] light:text-slate-800">
                {activeStep?.explanation || 'Enter operations or select a preset.'}
              </span>
              {activeStep?.evictedKey && (
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 light:text-rose-800">
                  Evicted: {activeStep.evictedKey}
                </span>
              )}
            </div>

            {/* Doubly Linked List (MRU -> LRU) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#8B949E]">
                <span>DOUBLY LINKED LIST (MRU → LRU)</span>
                <span>Recency promotions: {activeSnapshot.telemetry.recencyChanges}</span>
              </div>
              {activeSnapshot.listOrder.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#30363D] p-4 text-center text-xs font-mono text-[#8B949E]">
                  {capacity === 0 ? 'Capacity = 0 (no entries retained)' : 'Cache is empty'}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {activeSnapshot.listOrder.map((node, i) => (
                    <div key={node.key} className="flex items-center gap-2">
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs font-mono ${
                          i === 0
                            ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200 light:text-emerald-900'
                            : i === activeSnapshot.listOrder.length - 1
                              ? 'border-amber-400 bg-amber-500/15 text-amber-200 light:text-amber-900'
                              : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-800'
                        }`}
                      >
                        <div className="font-bold">{node.key}</div>
                        <div className="text-[10px] opacity-80">
                          {i === 0 ? 'MRU' : i === activeSnapshot.listOrder.length - 1 ? 'LRU' : `val:${node.value}`}
                        </div>
                      </div>
                      {i < activeSnapshot.listOrder.length - 1 && (
                        <span className="text-[#8B949E] font-mono text-xs">⇄</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hash Map & FIFO Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#212830] light:border-slate-200 text-xs font-mono">
              <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#161B22] light:bg-white p-3 space-y-1">
                <div className="text-[10px] uppercase text-[#8B949E]">Hash Map Keys (O(1) Lookup)</div>
                <div className="text-[#E6EDF3] light:text-slate-900">
                  {activeSnapshot.hashEntries.length > 0 ? activeSnapshot.hashEntries.join(', ') : 'Empty'}
                </div>
              </div>
              <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#161B22] light:bg-white p-3 space-y-1">
                <div className="text-[10px] uppercase text-[#8B949E]">
                  FIFO Comparison Queue (Hits: {fifoTel.hits}, Evictions: {fifoTel.evictions})
                </div>
                <div className="text-[#E6EDF3] light:text-slate-900">
                  {fifoTel.order.length > 0 ? fifoTel.order.join(' → ') : 'Empty'}
                </div>
              </div>
            </div>
          </div>

          {steps.length > 0 && (
            <PlaybackControls
              isPlaying={false}
              isCompleted={clampedStep >= steps.length - 1}
              status={clampedStep >= steps.length - 1 ? 'completed' : 'paused'}
              currentStep={clampedStep}
              totalSteps={steps.length}
              speed={1}
              onTogglePlay={() => setStepIndex((s) => (s + 1) % steps.length)}
              onRestart={() => setStepIndex(0)}
              onPrevStep={() => setStepIndex((s) => Math.max(0, s - 1))}
              onNextStep={() => setStepIndex((s) => Math.min(steps.length - 1, s + 1))}
              onGoToStep={(s) => setStepIndex(s)}
              onSpeedChange={() => {}}
            />
          )}
        </div>
      </div>
    </SystemsLabShell>
  );
}
