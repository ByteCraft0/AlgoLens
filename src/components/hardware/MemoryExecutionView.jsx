/**
 * @file MemoryExecutionView.jsx
 * Lazy-loaded Memory & Hardware Intelligence tab integrated into AlgoLens workspaces.
 * Synchronizes strictly with active execution frames and playback controls without
 * introducing competing timers or mutating algorithm state.
 */

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, Layers, GitBranch, HardDrive, Activity, Info, Play } from 'lucide-react';
import { simulateHardwareStateAtStep } from '../../hardware/memoryFrameAdapter.js';
import { SUPPORTED_DATA_TYPES } from '../../hardware/memoryEvents.js';
import { validateCacheConfig } from '../../hardware/cacheSimulator.js';
import { getInstrumentationCapability } from '../../hardware/instrumentationRegistry.js';
import { HardwareTelemetryStrip } from './HardwareTelemetryStrip.jsx';
import { VirtualMemoryInspector } from './VirtualMemoryInspector.jsx';
import { PointerHeapView } from './PointerHeapView.jsx';
import { CallStackVisualizer } from './CallStackVisualizer.jsx';
import { CacheSimulatorPanel } from './CacheSimulatorPanel.jsx';
import { ExecutionProfilerPanel } from './ExecutionProfilerPanel.jsx';

export function MemoryExecutionView({
  algorithmId,
  frames = [],
  stepIndex = 0,
  wallClockMs = null,
  onInitializeExecution = null,
  initializeLabel = 'Initialize Execution',
}) {
  const capability = useMemo(() => getInstrumentationCapability(algorithmId), [algorithmId]);
  const [subview, setSubview] = useState('memory'); // 'memory' | 'pointers' | 'stack' | 'cache' | 'profile'
  const [dataTypeId, setDataTypeId] = useState('int32');
  const [cacheConfig, setCacheConfig] = useState({
    capacityBytes: 256,
    lineSizeBytes: 16,
    associativity: 1,
    replacementPolicy: 'LRU',
  });

  const validCacheConfig = useMemo(() => {
    const check = validateCacheConfig(cacheConfig);
    return check.valid
      ? cacheConfig
      : { capacityBytes: 256, lineSizeBytes: 16, associativity: 1, replacementPolicy: 'LRU' };
  }, [cacheConfig]);

  const hardwareState = useMemo(
    () =>
      simulateHardwareStateAtStep({
        algorithmId,
        frames,
        stepIndex,
        cacheConfig: validCacheConfig,
        dataTypeId,
      }),
    [algorithmId, frames, stepIndex, validCacheConfig, dataTypeId]
  );

  if (!capability.supported) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#E6EDF3] light:text-slate-900">
          <Info className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
          <span>Memory &amp; Hardware Instrumentation Unavailable</span>
        </div>
        <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-2xl leading-relaxed">
          {capability.reason}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            to="/labs/memory-layout"
            className="px-3 py-1.5 rounded-lg bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 text-xs font-medium text-cyan-400 light:text-cyan-700 hover:border-cyan-400"
          >
            Open Memory Layout Lab →
          </Link>
          <Link
            to="/labs/cpu-cache"
            className="px-3 py-1.5 rounded-lg bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 text-xs font-medium text-cyan-400 light:text-cyan-700 hover:border-cyan-400"
          >
            Open CPU Cache Lab →
          </Link>
        </div>
      </div>
    );
  }

  if (hardwareState.uninitialized) {
    return (
      <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#E6EDF3] light:text-slate-900">
          <Cpu className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
          <span>Execution Not Initialized</span>
        </div>
        <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-2xl leading-relaxed">
          {capability.name || 'This algorithm'} supports deterministic memory &amp; hardware instrumentation, but no execution frames have been generated yet. Run an operation or initialize execution to inspect simulated memory blocks, pointers, and cache telemetry.
        </p>
        {onInitializeExecution && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onInitializeExecution}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold transition-colors algolens-press"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{initializeLabel}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  const subviews = [
    { id: 'memory', label: 'Memory', icon: HardDrive, enabled: capability.memory },
    { id: 'pointers', label: 'Pointers & Heap', icon: GitBranch, enabled: capability.pointers },
    { id: 'stack', label: 'Call Stack', icon: Layers, enabled: capability.callStack },
    { id: 'cache', label: 'CPU Cache', icon: Cpu, enabled: capability.cache },
    { id: 'profile', label: 'Profiler', icon: Activity, enabled: capability.profiling },
  ];

  const activeTab = subviews.find((s) => s.id === subview) ? subview : 'memory';

  return (
    <div className="space-y-4">
      <HardwareTelemetryStrip telemetry={hardwareState.telemetry} wallClockMs={wallClockMs} />

      {/* Subview navigation & Data-type selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-2.5">
        <div role="tablist" aria-label="Memory and execution subviews" className="flex flex-wrap items-center gap-1">
          {subviews.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSubview(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selected
                    ? 'bg-[#212830] light:bg-slate-100 text-cyan-300 light:text-cyan-700 border border-[#3D444D] light:border-slate-300'
                    : tab.enabled
                      ? 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900'
                      : 'text-[#8B949E]/60 light:text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {!tab.enabled && <span className="text-[10px] font-mono">(N/A)</span>}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 text-xs font-mono text-[#8B949E] light:text-slate-600">
          <span>Element type:</span>
          <select
            aria-label="Simulated element data type"
            value={dataTypeId}
            onChange={(e) => setDataTypeId(e.target.value)}
            className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 text-xs"
          >
            {Object.values(SUPPORTED_DATA_TYPES).map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {activeTab === 'memory' && <VirtualMemoryInspector memorySnapshot={hardwareState.memory} />}
      {activeTab === 'pointers' && (
        <PointerHeapView
          pointerSnapshot={hardwareState.pointers}
          languageModelNote={capability.languageModelNote}
        />
      )}
      {activeTab === 'stack' && <CallStackVisualizer callStackSnapshot={hardwareState.callStack} />}
      {activeTab === 'cache' && (
        <CacheSimulatorPanel
          cacheSnapshot={hardwareState.cache}
          cacheConfig={cacheConfig}
          onChangeCacheConfig={setCacheConfig}
        />
      )}
      {activeTab === 'profile' && <ExecutionProfilerPanel profilerSnapshot={hardwareState.profiler} />}
    </div>
  );
}
