import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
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
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { LazyMemoryExecutionTab } from '../components/hardware/LazyMemoryExecutionTab.jsx';
import { PlannedModulePage } from './PlannedModulePage.jsx';
import { recordStoredActivity } from '../services/storageService.js';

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

    recordStoredActivity({
      id: meta.id,
      title: meta.name,
      category: meta.category,
    });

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
      setAdapter(null);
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
  const isCompleted = frames.length > 1 && stepIndex >= frames.length - 1;
  const playbackStatus = isPlaying
    ? 'playing'
    : isCompleted
      ? 'completed'
      : stepIndex > 0
        ? 'paused'
        : 'ready';

  const handleInitialize = (customValues = null, customCycle = null, customCap = null) => {
    if (isPlaying) return;
    setError('');
    setLastResult(null);

    let vals = customValues;
    if (!vals) {
      const parsed = parseIntegerList(
        initInput,
        meta.isArrayBacked ? DS_LIMITS.MAX_ARRAY_CAPACITY : DS_LIMITS.MAX_LINKED_NODES
      );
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

  const sourceElement = (
    <SourceCodePanel
      algorithmId={meta.id}
      codeMap={adapter?.code || {}}
      activeLine={currentFrame?.activeLine || null}
    />
  );

  const controlsPanel = (
    <div className="space-y-4">
      {!meta.isExpressionMode && (
        <div className="space-y-2.5 pb-3 border-b border-[#2B313A] light:border-slate-200">
          <div>
            <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
              Initial Elements (comma-separated)
            </label>
            <input
              type="text"
              value={initInput}
              onChange={(e) => setInitInput(e.target.value)}
              disabled={isPlaying}
              className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-end gap-2">
            {meta.isArrayBacked && (
              <div className="w-24">
                <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
                  Capacity
                </label>
                <input
                  type="number"
                  min={1}
                  max={DS_LIMITS.MAX_ARRAY_CAPACITY}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  disabled={isPlaying}
                  className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                />
              </div>
            )}

            {id === 'floyd-cycle-detection' && (
              <div className="w-32">
                <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
                  Cycle Entry (-1 none)
                </label>
                <input
                  type="number"
                  min={-1}
                  max={DS_LIMITS.MAX_LINKED_NODES - 1}
                  value={cycleEntryIndex}
                  onChange={(e) => setCycleEntryIndex(Number(e.target.value))}
                  disabled={isPlaying}
                  className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => handleInitialize()}
              disabled={isPlaying}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 hover:border-cyan-500 text-xs font-mono text-[#E6EDF3] light:text-slate-800 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset / Init</span>
            </button>
          </div>
        </div>
      )}

      {/* Operation Execution */}
      <div className="space-y-3">
        {meta.isExpressionMode ? (
          <div>
            <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
              {id === 'balanced-parentheses' ? 'Bracket Expression' : 'Postfix Expression (space-separated)'}
            </label>
            <input
              type="text"
              value={exprInput}
              onChange={(e) => setExprInput(e.target.value)}
              disabled={isPlaying}
              className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
                Operation
              </label>
              <select
                value={selectedOp}
                onChange={(e) => setSelectedOp(e.target.value)}
                disabled={isPlaying}
                aria-label="Select Operation"
                className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              >
                {meta.supportedOperations.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {NEEDS_VALUE.has(selectedOp) && (
                <div>
                  <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
                    Value
                  </label>
                  <input
                    type="text"
                    value={opValue}
                    onChange={(e) => setOpValue(e.target.value)}
                    disabled={isPlaying}
                    aria-label="Operation Value"
                    className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                  />
                </div>
              )}

              {NEEDS_POSITION.has(selectedOp) && (
                <div>
                  <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1">
                    Position (0-based)
                  </label>
                  <input
                    type="text"
                    value={opPosition}
                    onChange={(e) => setOpPosition(e.target.value)}
                    disabled={isPlaying}
                    aria-label="Operation Position"
                    className="w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleExecuteOperation}
          disabled={isPlaying}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold disabled:opacity-50 algolens-press"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Execute</span>
        </button>

        {/* Presets */}
        <div className="flex flex-wrap gap-1.5 pt-1">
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
              className="px-2 py-1 rounded border border-[#2B313A] light:border-slate-300 text-[11px] font-mono text-[#8B949E] light:text-slate-700 hover:border-cyan-400 disabled:opacity-50"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Operation Statistics */}
      <div className="pt-3 border-t border-[#2B313A] light:border-slate-200 space-y-2">
        <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600">
          Operation Telemetry
        </div>
        {currentFrame?.stats && (
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono tabular-nums">
            {Object.entries(currentFrame.stats)
              .filter(([, v]) => v > 0)
              .map(([k, v]) => (
                <span key={k} className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#E6EDF3] light:text-slate-800">
                  {k}: <strong>{v}</strong>
                </span>
              ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <WorkspaceShell
      categoryKey="dataStructures"
      categoryLabel="Linked Structures"
      explorerPath="/workspace/data-structures/explorer"
      labPath="/workspace/data-structures/compare"
      title={meta.name}
      description={meta.description}
      badges={[meta.category]}
      timeComplexity={meta.complexity.time}
      spaceComplexity={meta.complexity.space}
      notice={
        (error || (lastResult && lastResult.ok)) && (
          <div className="space-y-2">
            {error && (
              <div className="flex items-center gap-2 text-xs font-mono text-rose-400 light:text-rose-700 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {lastResult && lastResult.ok && (
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 light:text-emerald-700 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Result: {JSON.stringify(lastResult)}</span>
              </div>
            )}
          </div>
        )
      }
      narration={currentFrame?.explanation || `Ready: ${meta.name}`}
      canvasContent={<DataStructureVisualizer frame={currentFrame} />}
      playbackControls={
        <PlaybackControls
          isPlaying={isPlaying}
          isCompleted={isCompleted}
          status={playbackStatus}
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
      }
      secondaryCanvasContent={<MemoryInspectorPanel frame={currentFrame} />}
      memoryContent={
        <div className="space-y-4">
          <MemoryInspectorPanel frame={currentFrame} />
          <LazyMemoryExecutionTab
            algorithmId={meta.id}
            frames={frames}
            stepIndex={stepIndex}
            onInitializeExecution={handleExecuteOperation}
            initializeLabel="Run Operation"
          />
        </div>
      }
      inspectorPanels={[
        { id: 'controls', label: 'Controls', content: controlsPanel },
        { id: 'source', label: 'Source', content: sourceElement },
      ]}
      sourceContent={sourceElement}
      learnContent={
        <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 space-y-2.5 text-sm text-[#8B949E] light:text-slate-600">
          <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
            {meta.name} — Complexity &amp; Mechanics
          </h2>
          <p>{meta.complexity.detail}</p>
          <p className="text-xs font-mono">
            Time: {meta.complexity.time} • Auxiliary Space: {meta.complexity.space}
          </p>
        </div>
      }
    />
  );
}
