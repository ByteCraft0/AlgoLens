/**
 * @file CpuCacheLabPage.jsx
 * Interactive CPU Cache Laboratory (P03).
 * Compares sequential vs strided memory access patterns across configurable
 * cache capacities, line sizes, associativity, and replacement policies.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Cpu } from 'lucide-react';
import { CacheSimulator, validateCacheConfig } from '../hardware/cacheSimulator.js';
import { computeElementAddress } from '../hardware/memoryAllocator.js';
import { CacheSimulatorPanel } from '../components/hardware/CacheSimulatorPanel.jsx';

function runAccessPattern(cacheConfig, pattern, strideElements = 1, arrayLength = 32) {
  const sim = new CacheSimulator(cacheConfig);
  const baseAddress = 0x2000;
  const elementSize = 4;

  if (pattern === 'sequential') {
    for (let i = 0; i < arrayLength; i += 1) {
      sim.access(computeElementAddress(baseAddress, i, elementSize), 'read', i);
    }
  } else if (pattern === 'strided') {
    for (let pass = 0; pass < strideElements; pass += 1) {
      for (let i = pass; i < arrayLength; i += strideElements) {
        sim.access(computeElementAddress(baseAddress, i, elementSize), 'read', i);
      }
    }
  } else if (pattern === 'repeated') {
    for (let rep = 0; rep < 4; rep += 1) {
      for (let i = 0; i < Math.min(8, arrayLength); i += 1) {
        sim.access(computeElementAddress(baseAddress, i, elementSize), 'read', rep * 8 + i);
      }
    }
  }
  return sim.getSnapshot();
}

export default function CpuCacheLabPage() {
  const [cacheConfig, setCacheConfig] = useState({
    capacityBytes: 128,
    lineSizeBytes: 16,
    associativity: 1,
    replacementPolicy: 'LRU',
  });
  const [pattern, setPattern] = useState('sequential');
  const [stride, setStride] = useState(8);

  const validation = useMemo(() => validateCacheConfig(cacheConfig), [cacheConfig]);

  const { activeSnapshot, sequentialMetrics, stridedMetrics } = useMemo(() => {
    if (!validation.valid) {
      return { activeSnapshot: null, sequentialMetrics: null, stridedMetrics: null };
    }
    const active = runAccessPattern(cacheConfig, pattern, stride);
    const seq = runAccessPattern(cacheConfig, 'sequential', 1);
    const str = runAccessPattern(cacheConfig, 'strided', stride);
    return {
      activeSnapshot: active,
      sequentialMetrics: seq.metrics,
      stridedMetrics: str.metrics,
    };
  }, [cacheConfig, pattern, stride, validation.valid]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="space-y-1 border-b border-[#30363D] light:border-slate-200 pb-4">
        <Link
          to="/labs"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-400 light:text-cyan-700 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Laboratories</span>
        </Link>
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-emerald-400 light:text-emerald-700" />
          <h1 className="text-xl sm:text-2xl font-bold text-[#E6EDF3] light:text-slate-900">
            CPU Cache &amp; Locality Laboratory
          </h1>
        </div>
        <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-2xl">
          Observe spatial and temporal locality across sequential, strided, and repeated memory-access traces under configurable cache geometries.
        </p>
      </div>

      {/* Pattern Selector & Locality Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase font-mono text-[#8B949E] light:text-slate-600">
            Memory Access Pattern
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'sequential', label: 'Sequential (Spatial Locality)' },
              { id: 'strided', label: `Strided (Stride = ${stride})` },
              { id: 'repeated', label: 'Repeated Hot Loop (Temporal Locality)' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPattern(p.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                  pattern === p.id
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 font-semibold'
                    : 'border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-700'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-mono text-[#8B949E] light:text-slate-600">
              Stride elements (for strided comparison): {stride} ({stride * 4} bytes)
            </span>
            <input
              type="range"
              min={2}
              max={16}
              step={2}
              value={stride}
              onChange={(e) => setStride(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>
        </div>

        {/* Sequential vs Strided Comparison Card */}
        {sequentialMetrics && stridedMetrics && (
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase font-mono text-[#8B949E] light:text-slate-600">
              Sequential vs. Strided Locality Comparison (32 × 4 B elements)
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-1">
                <div className="font-bold text-emerald-300 light:text-emerald-800">Sequential (Stride 1)</div>
                <div>Hit Rate: <strong>{sequentialMetrics.hitRate}%</strong></div>
                <div>Hits / Misses: <strong>{sequentialMetrics.hits} / {sequentialMetrics.misses}</strong></div>
              </div>
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-1">
                <div className="font-bold text-amber-300 light:text-amber-800">Strided (Stride {stride})</div>
                <div>Hit Rate: <strong>{stridedMetrics.hitRate}%</strong></div>
                <div>Hits / Misses: <strong>{stridedMetrics.hits} / {stridedMetrics.misses}</strong></div>
              </div>
            </div>
          </div>
        )}
      </div>

      <CacheSimulatorPanel
        cacheSnapshot={activeSnapshot}
        cacheConfig={cacheConfig}
        onChangeCacheConfig={setCacheConfig}
      />
    </div>
  );
}
