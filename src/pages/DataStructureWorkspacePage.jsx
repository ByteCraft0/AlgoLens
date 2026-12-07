import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, RotateCcw, AlertCircle, CheckCircle2, GitCompare } from 'lucide-react';
import { getDataStructureById } from '../algorithms/dataStructures/catalogue.js';
import { loadDataStructureAdapter, getCachedDataStructureAdapter } from '../algorithms/dataStructures/adapter.js';
import { DS_LIMITS, DSOperationType, parseIntegerList, isValidInt32 } from '../algorithms/dataStructures/contracts.js';
import {
  createInitialStructureState,
  buildIdleFrame,
  executeStructureOperation,
} from '../algorithms/dataStructures/operations.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { DataStructureVisualizer } from '../components/visualizers/DataStructureVisualizer.jsx';
import { MemoryInspectorPanel } from '../components/visualizers/MemoryInspectorPanel.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { PlannedModulePage } from './PlannedModulePage.jsx';

const NEEDS_VALUE = new Set([
  DSOperationType.INSERT_BEGINNING,
  DSOperationType.INSERT_END,
  DSOperationType.INSERT_POSITION,
  DSOperationType.DELETE_VALUE,
  DSOperationType.SEARCH,
  DSOperationType.PUSH,
  DSOperationType.ENQUEUE,
  DSOperationType.INSERT_FRONT,
  DSOperationType.INSERT_REAR,
]);

const NEEDS_POSITION = new Set([
  DSOperationType.INSERT_POSITION,
  DSOperationType.DELETE_POSITION,
]);

export function DataStructureWorkspacePage({ algorithmId: explicitId = null }) {
  const params = useParams();
  const id = explicitId || params.algorithmId || 'singly-linked-list-traversal';
  const meta = getDataStructureById(id);

  const [adapter, setAdapter] = useState(() => getCachedDataStructureAdapter(id));
  const [initInput, setInitInput] = useState('10, 20, 30, 40');
  const [capacity, setCapacity] = useState(DS_LIMITS.DEFAULT_ARRAY_CAPACITY);
  const [cycleEntryIndex, setCycleEntryIndex] = useState(1);

  const [committedState, setCommittedState] = useState(null);
  const [frames, setFrames] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const [selectedOp, setSelectedOp] = useState('');
  const [opValue, setOpValue] = useState('25');
  const [opPosition, setOpPosition] = useState('1');
  const [exprInput, setExprInput] = useState('');
  const [error, setError] = useState('');
  const [lastResult, setLastResult] = useState(null);

  const timerRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (timerRef.current) clearInterval(timerRef.current);
    setIsPlaying(false);
    setError('');
    setLastResult(null);

    if (!meta) return undefined;

    const defaultOp = meta.supportedOperations[0] || DSOperationType.TRAVERSE;
    setSelectedOp(defaultOp);

    if (meta.isExpressionMode) {
      const preset = meta.presets[0]?.expression || '';
      setExprInput(preset);
    } else if (meta.id === 'floyd-cycle-detection') {
      const p = meta.presets[0];
      setInitInput(p.values.join(', '));
      setCycleEntryIndex(p.cycleEntryIndex);
    } else {
      setInitInput('10, 20, 30, 40');
    }

    const initial = createInitialStructureState(id, {
      values: meta.id === 'floyd-cycle-detection' ? meta.presets[0].values : [10, 20, 30, 40],
      capacity: DS_LIMITS.DEFAULT_ARRAY_CAPACITY,
      cycleEntryIndex: meta.id === 'floyd-cycle-detection' ? meta.presets[0].cycleEntryIndex : -1,
    });
    setCommittedState(initial);
    setFrames([buildIdleFrame(id, initial, `Initialized ${meta.name}.`)]);
    setStepIndex(0);

    const cached = getCachedDataStructureAdapter(id);
    if (cached) {
      setAdapter(cached);
    } else {
      loadDataStructureAdapter(id).then((loaded) => {
        if (active && loaded) setAdapter(loaded);
      });
    }

    return () => {
      active = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [id, meta]);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!isPlaying || frames.length <= 1) return undefined;

    const intervalMs = Math.max(120, Math.round(700 / speed));
    timerRef.current = setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, speed, frames.length]);

  if (!meta) {
    return (
      <PlannedModulePage
        category="Data Structures"
        title="Unknown Data Structure"
        description={`No data structure entry found for "${id}".`}
        plannedAlgorithms={[]}
        targetPhase="Phase 03"
      />
    );
  }

  const currentFrame = frames[stepIndex] || frames[0] || null;
  const isCompleted = frames.length > 0 && stepIndex >= frames.length - 1;

  const handleInitialize = (customValues = null, customCycle = null, customCap = null) => {
    if (isPlaying) return;
    setError('');
    setLastResult(null);

    let vals = customValues;
    if (!vals) {
      const parsed = parseIntegerList(initInput, meta.isArrayBacked ? DS_LIMITS.MAX_ARRAY_CAPACITY : DS_LIMITS.MAX_LINKED_NODES);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      vals = parsed.values;
    }

    const cap = customCap ?? Number(capacity);
    if (meta.isArrayBacked && (!Number.isInteger(cap) || cap < 1 || cap > DS_LIMITS.MAX_ARRAY_CAPACITY)) {
      setError(`Capacity must be between 1 and ${DS_LIMITS.MAX_ARRAY_CAPACITY}.`);
      return;
    }
    if (meta.isArrayBacked && vals.length > cap) {
      setError(`Initial values (${vals.length}) exceed capacity (${cap}).`);
      return;
    }

    const cyc = customCycle !== null ? customCycle : Number(cycleEntryIndex);
    if (id === 'floyd-cycle-detection' && cyc >= vals.length) {
      setError('Cycle entry index must be < node count (or -1 for acyclic).');
      return;
    }

    const next = createInitialStructureState(id, { values: vals, capacity: cap, cycleEntryIndex: cyc });
    setCommittedState(next);
    setFrames([buildIdleFrame(id, next, `Initialized ${meta.name}.`)]);
    setStepIndex(0);
  };

  const handleExecuteOperation = () => {
    if (isPlaying || !committedState) return;
    setError('');

    const payload = {};
    if (meta.isExpressionMode) {
      payload.expression = exprInput;
    } else {
      if (NEEDS_VALUE.has(selectedOp)) {
        if (!/^-?\d+$/.test(opValue.trim()) || !isValidInt32(Number(opValue.trim()))) {
          setError('Value must be a valid 32-bit signed integer.');
          return;
        }
        payload.value = Number(opValue.trim());
      }
      if (NEEDS_POSITION.has(selectedOp)) {
        if (!/^-?\d+$/.test(opPosition.trim())) {
          setError('Position must be an integer.');
          return;
        }
        payload.position = Number(opPosition.trim());
      }
    }

    const outcome = executeStructureOperation(id, committedState, selectedOp, payload);
    setCommittedState(outcome.nextState);
    setFrames(outcome.frames);
    setStepIndex(0);
    setLastResult(outcome.result);
    if (!outcome.result.ok && outcome.result.error) {
      setError(outcome.result.error);
    } else if (outcome.frames.length > 1) {
      setIsPlaying(true);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#30363D] light:border-[#D0D7DE] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-[#8B949E]">
            <Link to="/workspace/data-structures/explorer" className="inline-flex items-center gap-1 hover:text-indigo-400">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Explorer</span>
            </Link>
            <span>/</span>
            <span className="text-cyan-400">{meta.category}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#E6EDF3] light:text-[#1F2328]">
            {meta.name}
          </h1>
          <p className="text-xs text-[#8B949E] light:text-[#656D76]">{meta.description}</p>
        </div>

        <Link
          to="/workspace/data-structures/compare"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white text-xs font-mono hover:border-indigo-500"
        >
          <GitCompare className="w-3.5 h-3.5 text-cyan-400" />
          <span>Compare Lab</span>
        </Link>
      </div>

      {/* Operation Workbench Controls */}
      <div className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white p-4 space-y-4">
        {!meta.isExpressionMode && (
          <div className="flex flex-wrap items-end gap-3 pb-3 border-b border-[#30363D]/40">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">
                Initial Elements (comma-separated)
              </label>
              <input
                type="text"
                value={initInput}
                onChange={(e) => setInitInput(e.target.value)}
                disabled={isPlaying}
                className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
              />
            </div>
            {meta.isArrayBacked && (
              <div className="w-28">
                <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={DS_LIMITS.MAX_ARRAY_CAPACITY}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  disabled={isPlaying}
                  className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
                />
              </div>
            )}
            {id === 'floyd-cycle-detection' && (
              <div className="w-36">
                <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Cycle Entry (-1 none)</label>
                <input
                  type="number"
                  min={-1}
                  max={DS_LIMITS.MAX_LINKED_NODES - 1}
                  value={cycleEntryIndex}
                  onChange={(e) => setCycleEntryIndex(Number(e.target.value))}
                  disabled={isPlaying}
                  className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => handleInitialize()}
              disabled={isPlaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500 text-xs font-mono disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset / Init</span>
            </button>
          </div>
        )}

        {/* Operation Execution Row */}
        <div className="flex flex-wrap items-end gap-3">
          {meta.isExpressionMode ? (
            <div className="flex-1 min-w-[240px]">
              <label className="block text-[11px] font-mono text-[#8B949E] mb-1">
                {id === 'balanced-parentheses' ? 'Bracket Expression' : 'Postfix Expression (space-separated)'}
              </label>
              <input
                type="text"
                value={exprInput}
                onChange={(e) => setExprInput(e.target.value)}
                disabled={isPlaying}
                className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
              />
            </div>
          ) : (
            <>
              <div className="min-w-[180px]">
                <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Operation</label>
                <select
                  value={selectedOp}
                  onChange={(e) => setSelectedOp(e.target.value)}
                  disabled={isPlaying}
                  aria-label="Select Operation"
                  className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
                >
                  {meta.supportedOperations.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>

              {NEEDS_VALUE.has(selectedOp) && (
                <div className="w-28">
                  <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Value</label>
                  <input
                    type="text"
                    value={opValue}
                    onChange={(e) => setOpValue(e.target.value)}
                    disabled={isPlaying}
                    aria-label="Operation Value"
                    className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              )}

              {NEEDS_POSITION.has(selectedOp) && (
                <div className="w-28">
                  <label className="block text-[11px] font-mono text-[#8B949E] mb-1">Position (0-based)</label>
                  <input
                    type="text"
                    value={opPosition}
                    onChange={(e) => setOpPosition(e.target.value)}
                    disabled={isPlaying}
                    aria-label="Operation Position"
                    className="w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleExecuteOperation}
            disabled={isPlaying}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-medium disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Execute</span>
          </button>

          {/* Presets */}
          <div className="flex flex-wrap gap-1.5 ml-auto">
            {meta.presets.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={isPlaying}
                onClick={() => {
                  if (meta.isExpressionMode) {
                    setExprInput(p.expression);
                  } else {
                    setInitInput(p.values.join(', '));
                    if (p.cycleEntryIndex !== undefined) setCycleEntryIndex(p.cycleEntryIndex);
                    handleInitialize(p.values, p.cycleEntryIndex ?? -1);
                  }
                }}
                className="px-2.5 py-1 rounded border border-[#30363D] light:border-[#D0D7DE] text-[11px] font-mono text-[#8B949E] hover:border-indigo-500 disabled:opacity-50"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-xs font-mono text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {lastResult && lastResult.ok && (
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Result: {JSON.stringify(lastResult)}
            </span>
          </div>
        )}
      </div>

      {/* Main Visualization & Playback */}
      <DataStructureVisualizer frame={currentFrame} />

      <PlaybackControls
        isPlaying={isPlaying}
        isCompleted={isCompleted}
        currentStep={stepIndex}
        totalSteps={frames.length}
        speed={speed}
        onTogglePlay={() => {
          if (frames.length <= 1) return;
          if (isCompleted) setStepIndex(0);
          setIsPlaying((p) => !p);
        }}
        onRestart={() => {
          setIsPlaying(false);
          setStepIndex(0);
        }}
        onPrevStep={() => {
          setIsPlaying(false);
          setStepIndex((i) => Math.max(0, i - 1));
        }}
        onNextStep={() => {
          setIsPlaying(false);
          setStepIndex((i) => Math.min(frames.length - 1, i + 1));
        }}
        onGoToStep={(idx) => {
          setIsPlaying(false);
          setStepIndex(idx);
        }}
        onSpeedChange={setSpeed}
      />

      {/* Memory Inspector + Complexity & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MemoryInspectorPanel frame={currentFrame} />

        <div className="rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white p-4 space-y-3">
          <div className="text-xs font-mono font-semibold text-[#E6EDF3] light:text-[#1F2328]">
            Complexity & Operation Statistics
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]/50">
              <div className="text-[#8B949E] text-[10px]">Time</div>
              <div className="text-indigo-400 font-bold">{meta.complexity.time}</div>
            </div>
            <div className="p-2 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]/50">
              <div className="text-[#8B949E] text-[10px]">Auxiliary Space</div>
              <div className="text-cyan-400 font-bold">{meta.complexity.space}</div>
            </div>
          </div>
          <p className="text-xs text-[#8B949E]">{meta.complexity.detail}</p>
          {currentFrame?.stats && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#30363D]/40 text-[11px] font-mono">
              {Object.entries(currentFrame.stats)
                .filter(([, v]) => v > 0)
                .map(([k, v]) => (
                  <span key={k} className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
                    {k}: <strong>{v}</strong>
                  </span>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* 5-Language Source Code Panel */}
      <SourceCodePanel
        algorithmId={meta.id}
        codeMap={adapter?.code || {}}
        activeLine={currentFrame?.activeLine || null}
      />
    </div>
  );
}
