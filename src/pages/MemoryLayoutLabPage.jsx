/**
 * @file MemoryLayoutLabPage.jsx
 * Interactive Memory Layout Laboratory (P03).
 * Allows students to explore contiguous arrays, element sizes, address calculations,
 * block allocation/release, free-region reuse, and controlled invalid-access diagnostics.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HardDrive, Plus, Trash2, AlertTriangle, RotateCcw } from 'lucide-react';
import {
  computeElementAddress,
  SimulatedMemoryAllocator,
} from '../hardware/memoryAllocator.js';
import {
  formatHexAddress,
  MEMORY_REGIONS,
  SUPPORTED_DATA_TYPES,
} from '../hardware/memoryEvents.js';
import { VirtualMemoryInspector } from '../components/hardware/VirtualMemoryInspector.jsx';

const INITIAL_OPS = [
  { kind: 'alloc', id: 'arrA', label: 'scores', count: 5, dataTypeId: 'int32', values: [12, 24, 36, 48, 60] },
  { kind: 'alloc', id: 'arrB', label: 'flags', count: 4, dataTypeId: 'char', values: [1, 0, 1, 1] },
];

export default function MemoryLayoutLabPage() {
  const [dataTypeId, setDataTypeId] = useState('int32');
  const [labelInput, setLabelInput] = useState('buffer');
  const [valuesInput, setValuesInput] = useState('10, 20, 30, 40');
  const [ops, setOps] = useState(INITIAL_OPS);
  const [diagnosticProbe, setDiagnosticProbe] = useState(null); // null | 'oob' | 'uaf'
  const [selectedIndex, setSelectedIndex] = useState(2);

  const selectedType = SUPPORTED_DATA_TYPES[dataTypeId] || SUPPORTED_DATA_TYPES.int32;

  const { snapshot, probeError } = useMemo(() => {
    const allocator = new SimulatedMemoryAllocator();
    let step = 0;
    for (const op of ops) {
      step += 1;
      if (op.kind === 'alloc') {
        const dt = SUPPORTED_DATA_TYPES[op.dataTypeId] || SUPPORTED_DATA_TYPES.int32;
        try {
          allocator.allocateBlock({
            id: op.id,
            label: op.label,
            region: MEMORY_REGIONS.HEAP,
            elementSize: dt.sizeBytes,
            elementCount: op.count,
            alignment: dt.alignment,
            values: op.values,
            stepIndex: step,
          });
        } catch {
          // Recorded in diagnostics
        }
      } else if (op.kind === 'release') {
        allocator.releaseBlock(op.id, step);
      }
    }

    let err = null;
    if (diagnosticProbe === 'oob') {
      const firstActive = allocator.getActiveBlocks()[0];
      if (firstActive) {
        const res = allocator.readMemory(firstActive.id, firstActive.elementCount + 2, step + 1);
        err = res.error || null;
      }
    } else if (diagnosticProbe === 'uaf') {
      const released = allocator.getAllBlocks().find((b) => b.released);
      if (released) {
        const res = allocator.readMemory(released.id, 0, step + 1);
        err = res.error || null;
      } else {
        err = 'Release a block first to observe a controlled use-after-free diagnostic.';
      }
    }

    return { snapshot: allocator.getSnapshot(), probeError: err };
  }, [ops, diagnosticProbe]);

  const handleAllocate = (e) => {
    e.preventDefault();
    const parsed = valuesInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 16);
    const count = Math.max(1, parsed.length || 4);
    const id = `blk-${ops.length + 1}`;
    setDiagnosticProbe(null);
    setOps((prev) => [
      ...prev,
      {
        kind: 'alloc',
        id,
        label: labelInput.trim() || id,
        count,
        dataTypeId,
        values: parsed.length > 0 ? parsed : Array.from({ length: count }, (_, i) => (i + 1) * 10),
      },
    ]);
  };

  const handleReleaseLast = () => {
    const activeIds = new Set();
    for (const op of ops) {
      if (op.kind === 'alloc') activeIds.add(op.id);
      if (op.kind === 'release') activeIds.delete(op.id);
    }
    const lastActive = Array.from(activeIds).pop();
    if (!lastActive) return;
    setDiagnosticProbe(null);
    setOps((prev) => [...prev, { kind: 'release', id: lastActive }]);
  };

  const baseExampleAddr = 0x2000;
  const computedAddr = computeElementAddress(baseExampleAddr, selectedIndex, selectedType.sizeBytes);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#30363D] light:border-slate-200 pb-4">
        <div className="space-y-1">
          <Link
            to="/labs"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-400 light:text-cyan-700 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Laboratories</span>
          </Link>
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-cyan-400 light:text-cyan-700" />
            <h1 className="text-xl sm:text-2xl font-bold text-[#E6EDF3] light:text-slate-900">
              Memory Layout Laboratory
            </h1>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-2xl">
            Explore contiguous array address arithmetic, data-type byte widths, aligned heap allocation, block release reuse, and controlled bounds diagnostics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setOps(INITIAL_OPS);
            setDiagnosticProbe(null);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-xs font-medium text-[#E6EDF3] light:text-slate-900 hover:border-cyan-400"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Lab</span>
        </button>
      </div>

      {/* Address Formula Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase font-mono text-[#8B949E] light:text-slate-600">
            Contiguous Address Formula
          </h2>
          <div className="rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200 p-3 font-mono text-xs space-y-1.5">
            <div className="text-[#8B949E] light:text-slate-600">
              address = baseAddress + (index × elementSize)
            </div>
            <div className="text-cyan-400 light:text-cyan-700 font-bold">
              {formatHexAddress(baseExampleAddr)} + ({selectedIndex} × {selectedType.sizeBytes} B) ={' '}
              {formatHexAddress(computedAddr)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Element Type</span>
              <select
                value={dataTypeId}
                onChange={(e) => setDataTypeId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono"
              >
                {Object.values(SUPPORTED_DATA_TYPES).map((dt) => (
                  <option key={dt.id} value={dt.id}>
                    {dt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">
                Element Index: {selectedIndex}
              </span>
              <input
                type="range"
                min={0}
                max={15}
                value={selectedIndex}
                onChange={(e) => setSelectedIndex(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </label>
          </div>
        </div>

        {/* Allocator Controls */}
        <form
          onSubmit={handleAllocate}
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3"
        >
          <h2 className="text-xs font-bold uppercase font-mono text-[#8B949E] light:text-slate-600">
            Simulated Heap Block Controls
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Variable Label</span>
              <input
                type="text"
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">Initial Values</span>
              <input
                type="text"
                value={valuesInput}
                onChange={(e) => setValuesInput(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Allocate Block</span>
            </button>
            <button
              type="button"
              onClick={handleReleaseLast}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Release Last Block</span>
            </button>
            <button
              type="button"
              onClick={() => setDiagnosticProbe('oob')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 light:text-amber-700 text-xs font-semibold"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Test Out-of-Bounds</span>
            </button>
            <button
              type="button"
              onClick={() => setDiagnosticProbe('uaf')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 light:text-amber-700 text-xs font-semibold"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Test Use-After-Free</span>
            </button>
          </div>

          {probeError && (
            <div role="status" className="text-xs font-mono text-amber-300 light:text-amber-800">
              {probeError}
            </div>
          )}
        </form>
      </div>

      <VirtualMemoryInspector memorySnapshot={snapshot} />
    </div>
  );
}
