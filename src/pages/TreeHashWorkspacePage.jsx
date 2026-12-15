/**
 * @file TreeHashWorkspacePage.jsx
 * Unified Interactive Tree & Hashing Visualization Studio (Phase 04 Flagship)
 * integrated into the P01 Universal Instrument Bench WorkspaceShell.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Layers,
  Shuffle,
  Trash2,
  Plus,
} from 'lucide-react';
import { getTreeOrHashById, getCompatibleSiblings } from '../algorithms/trees/catalogue.js';
import { loadTreeOrHashAdapter, getCachedTreeOrHashAdapter } from '../algorithms/trees/adapter.js';
import {
  TreeOperationType,
  parseLevelOrderInput,
  parseIntegerArrayInput,
  TREE_LIMITS,
} from '../algorithms/trees/contracts.js';
import {
  BINARY_TREE_PRESETS,
  buildBinaryTreeFromTokens,
  cloneTreeState,
  createTreeNode,
  generateSeededBinaryTreeTokens,
} from '../algorithms/trees/nodeModel.js';
import {
  buildIdleTreeOrHashFrame,
  createInitialTreeOrHashState,
  executeTreeOrHashOperation,
} from '../algorithms/trees/operations.js';
import { buildInitialHeapState } from '../algorithms/trees/heapOps.js';
import { buildInitialHashState } from '../algorithms/hashing/hashEngine.js';
import { useTreeStudio } from '../context/TreeStudioContext.jsx';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { TreeStudioVisualizer } from '../components/visualizers/TreeStudioVisualizer.jsx';
import { HashingStudioVisualizer } from '../components/visualizers/HashingStudioVisualizer.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { LazyMemoryExecutionTab } from '../components/hardware/LazyMemoryExecutionTab.jsx';
import { PlannedModulePage } from './PlannedModulePage.jsx';
import { recordStoredActivity } from '../services/storageService.js';

export function TreeHashWorkspacePage({ algorithmId: explicitId = null, defaultGroup = 'trees' }) {
  const params = useParams();
  const navigate = useNavigate();
  const id = explicitId || params.algorithmId || (defaultGroup === 'hashing' ? 'hash-separate-chaining' : 'binary-tree-preorder');
  const meta = getTreeOrHashById(id);
  const siblings = useMemo(() => (meta ? getCompatibleSiblings(id) : []), [id, meta]);

  const studio = useTreeStudio();

  const [adapter, setAdapter] = useState(() => getCachedTreeOrHashAdapter(id));
  const [committedState, setCommittedState] = useState(null);
  const [frames, setFrames] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const [selectedOp, setSelectedOp] = useState('');
  const [opValue, setOpValue] = useState('35');
  const [opPriority, setOpPriority] = useState('1');
  const [opWord, setOpWord] = useState('algolens');
  const [opIndex, setOpIndex] = useState('1');
  const [opRightIndex, setOpRightIndex] = useState('4');
  const [customTreeInput, setCustomTreeInput] = useState('50, 30, 70, 20, 40, 60, 80');
  const [selectedNode, setSelectedNode] = useState(null);
  const [showAddresses, setShowAddresses] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastResult, setLastResult] = useState(null);

  const timerRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (timerRef.current) clearInterval(timerRef.current);
    setIsPlaying(false);
    setError('');
    setLastResult(null);
    setSelectedNode(null);

    if (!meta) return undefined;

    recordStoredActivity({
      id: meta.id,
      title: meta.name,
      category: meta.group === 'hashing' ? 'Hashing' : 'Trees',
    });

    const family = meta.studioFamily;
    let session = studio?.getSession(family);
    let sessionNotice = '';

    if (!session) {
      session = {
        algorithmId: id,
        state: createInitialTreeOrHashState(id),
        notice: '',
      };
      studio?.setSession(family, session);
    } else if (family === 'heap' && session.state.kind !== id) {
      const rawVals = (session.state.array || []).map((item) =>
        typeof item === 'object' ? item.value : item
      );
      session = {
        algorithmId: id,
        state: buildInitialHeapState(rawVals, id),
        notice: `Rebuilt ${meta.name} from ${rawVals.length} element(s) to preserve heap invariant.`,
      };
      sessionNotice = session.notice;
      studio?.setSession(family, session);
    } else if (family === 'hashing' && session.state.strategy !== id) {
      const keys = session.state.logicalKeys || [];
      const cap = session.state.capacity || 11;
      session = {
        algorithmId: id,
        state: buildInitialHashState(id, cap, keys),
        notice: `Rebuilt ${meta.name} from ${keys.length} logical key(s); physical bucket positions updated.`,
      };
      sessionNotice = session.notice;
      studio?.setSession(family, session);
    } else {
      sessionNotice = session.notice || '';
    }

    const activeState = session.state;
    setNotice(sessionNotice);
    setCommittedState(activeState);

    const defaultOp = meta.supportedOperations[0] || TreeOperationType.PREORDER;
    setSelectedOp(defaultOp);

    if (activeState) {
      setFrames([buildIdleTreeOrHashFrame(id, activeState, `Ready: ${meta.name} (tree preserved).`)]);
      setStepIndex(0);
    }

    const cached = getCachedTreeOrHashAdapter(id);
    if (cached) {
      setAdapter(cached);
    } else {
      setAdapter(null);
      loadTreeOrHashAdapter(id)
        .then(loaded => {
          if (!active) return;

          if (loaded) {
            setAdapter(loaded);
          } else {
            setError('Algorithm source could not be loaded.');
          }
        })
        .catch(() => {
          if (active) {
            setError('Algorithm source could not be loaded.');
          }
        });
    }

    return () => {
      active = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [id, meta, studio]);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!isPlaying || frames.length <= 1) return undefined;

    const intervalMs = Math.max(100, Math.round(650 / speed));
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }

        return prev + 1;
      });
    }, intervalMs);

    timerRef.current = timer;

    return () => {
      clearInterval(timer);

      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
  }, [isPlaying, speed, frames]);

  if (!meta) {
    return (
      <PlannedModulePage
        category="Trees & Hashing"
        title="Unknown Module"
        description={`No tree or hashing entry found for "${id}".`}
        plannedAlgorithms={[]}
        targetPhase="Phase 04"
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

  const commitNewState = (nextState, msg = '') => {
    setCommittedState(nextState);
    if (meta) {
      studio?.setSession(meta.studioFamily, { algorithmId: id, state: nextState, notice: msg });
    }
  };

  const handleRunOperation = (overrideOp = null) => {
    if (!committedState) return;
    setIsPlaying(false);
    setError('');
    setNotice('');

    const op = overrideOp || selectedOp;
    const paramsObj = {
      value: opValue,
      priority: opPriority,
      word: opWord,
      index: opIndex,
      left: opIndex,
      right: opRightIndex,
      key: opValue,
    };

    const res = executeTreeOrHashOperation(id, committedState, op, paramsObj);
    setLastResult(res.result);
    if (!res.result.ok) {
      setError(res.result.error || 'Operation failed.');
      if (res.frames.length > 0) {
        setFrames(res.frames);
        setStepIndex(res.frames.length - 1);
      }
      return;
    }

    commitNewState(res.nextState);
    if (res.frames.length > 0) {
      setFrames(res.frames);
      setStepIndex(0);
      setIsPlaying(true);
    }
  };

  const handleLoadBinaryPreset = (presetKey) => {
    setIsPlaying(false);
    setError('');
    setLastResult(null);
    setSelectedNode(null);
    let tokens = BINARY_TREE_PRESETS[presetKey] ?? BINARY_TREE_PRESETS.default;
    if (presetKey === 'random') {
      tokens = generateSeededBinaryTreeTokens(Date.now() % 10000, 9);
    }
    const nextState = buildBinaryTreeFromTokens(tokens);
    setCustomTreeInput(tokens.map((t) => (t === null ? 'null' : t)).join(', '));
    commitNewState(nextState, `Loaded ${presetKey} binary tree.`);
    setFrames([buildIdleTreeOrHashFrame(id, nextState, `Loaded ${presetKey} tree.`)]);
    setStepIndex(0);
  };

  const handleApplyCustomTree = () => {
    setIsPlaying(false);
    setError('');
    const parsed = parseLevelOrderInput(customTreeInput, TREE_LIMITS.MAX_BINARY_NODES);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const nextState = buildBinaryTreeFromTokens(parsed.tokens);

    setSelectedNode(null);
    setLastResult(null);
    setNotice('');

    commitNewState(nextState, 'Applied custom level-order tree.');
    setFrames([buildIdleTreeOrHashFrame(id, nextState, 'Custom tree ready.')]);
    setStepIndex(0);
  };

  const handleBinaryNodeAction = (action) => {
    if (!committedState || meta.studioFamily !== 'binary-tree') return;
    setError('');
    const allowedActions = [
      'add-root',
      'add-left',
      'add-right',
      'edit',
      'remove-subtree',
    ];

    if (!allowedActions.includes(action)) {
      setError('Unsupported binary tree action.');
      return;
    }

    const rawValue = String(opValue ?? '').trim();
    const valNum = Number(rawValue);

    if (
      action !== 'remove-subtree' &&
      (
        !/^[+-]?\d+$/.test(rawValue) ||
        !Number.isSafeInteger(valNum)
      )
    ) {
      setError('Enter a valid integer value first.');
      return;
    }

    if (
      action !== 'add-root' &&
      (
        !selectedNode ||
        !committedState.nodes.has(selectedNode.id)
      )
    ) {
      setSelectedNode(null);
      setError('Click a node in the canvas to select it first.');
      return;
    }

    const next = cloneTreeState(committedState);
    if (action === 'add-root') {
      if (next.rootId) {
        setError('Root already exists. Reset or select a node to add children.');
        return;
      }
      const r = createTreeNode(next.nextNumericId++, valNum);
      next.nodes.set(r.id, r);
      next.rootId = r.id;
      next.size = 1;
    } else if (action === 'add-left' || action === 'add-right') {
      if (!selectedNode) {
        setError('Click a node in the canvas to select it first.');
        return;
      }
      const parent = next.nodes.get(selectedNode.id);
      if (!parent) return;
      if (action === 'add-left' && parent.leftId) {
        setError('Selected node already has a left child.');
        return;
      }
      if (action === 'add-right' && parent.rightId) {
        setError('Selected node already has a right child.');
        return;
      }
      if (next.nodes.size >= TREE_LIMITS.MAX_BINARY_NODES) {
        setError(`Limit of ${TREE_LIMITS.MAX_BINARY_NODES} nodes reached.`);
        return;
      }
      const child = createTreeNode(next.nextNumericId++, valNum, { parentId: parent.id });
      next.nodes.set(child.id, child);
      if (action === 'add-left') parent.leftId = child.id;
      else parent.rightId = child.id;
      next.size = next.nodes.size;
    } else if (action === 'edit' && selectedNode) {
      const target = next.nodes.get(selectedNode.id);
      if (target) {
        target.value = valNum;

        setSelectedNode(previous =>
          previous
            ? { ...previous, value: valNum }
            : null
        );
      }
    } else if (action === 'remove-subtree' && selectedNode) {
      const removeRec = (nid) => {
        const n = next.nodes.get(nid);
        if (!n) return;
        if (n.leftId) removeRec(n.leftId);
        if (n.rightId) removeRec(n.rightId);
        next.nodes.delete(nid);
      };
      const target = next.nodes.get(selectedNode.id);
      if (target) {
        if (!target.parentId) {
          next.rootId = null;
        } else {
          const p = next.nodes.get(target.parentId);
          if (p.leftId === target.id) p.leftId = null;
          if (p.rightId === target.id) p.rightId = null;
        }
        removeRec(target.id);
        next.size = next.nodes.size;
        setSelectedNode(null);
      }
    }
    setIsPlaying(false);
    setLastResult(null);
    setNotice('');

    commitNewState(next);
    setFrames([buildIdleTreeOrHashFrame(id, next, 'Updated binary tree structure.')]);
    setStepIndex(0);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setError('');
    setLastResult(null);
    setNotice('');
    setSelectedNode(null);
    const fresh = createInitialTreeOrHashState(id);
    if (meta) {
      studio?.setSession(meta.studioFamily, { algorithmId: id, state: fresh, notice: '' });
    }
    setCommittedState(fresh);
    setFrames([buildIdleTreeOrHashFrame(id, fresh, `Reset ${meta.name} to default.`)]);
    setStepIndex(0);
  };

  const handleSwitchAlgorithm = (targetId) => {
    if (targetId === id) return;
    setIsPlaying(false);
    const targetMeta = getTreeOrHashById(targetId);
    if (!targetMeta) return;
    const base = targetMeta.group === 'hashing' ? '/workspace/hashing' : '/workspace/trees';
    navigate(`${base}/${targetMeta.slug}`);
  };

  const handleCustomArrayApply = () => {
    const parsed = parseIntegerArrayInput(
      customTreeInput,
      meta.id === 'segment-tree' ? TREE_LIMITS.MAX_SEGMENT_ARRAY : TREE_LIMITS.MAX_FENWICK_ARRAY
    );
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setIsPlaying(false);
    setError('');
    setNotice('');
    setLastResult(null);
    setSelectedNode(null);

    const fresh = createInitialTreeOrHashState(id, { values: parsed.values });
    if (meta) {
      studio?.setSession(meta.studioFamily, { algorithmId: id, state: fresh, notice: '' });
    }
    setCommittedState(fresh);
    setFrames([buildIdleTreeOrHashFrame(id, fresh, `Rebuilt ${meta.name} from [${parsed.values.join(', ')}].`)]);
    setStepIndex(0);
  };

  const isBinaryTree = meta.studioFamily === 'binary-tree';
  const isRangeQuery = meta.studioFamily === 'range-query';
  const isTrie = meta.studioFamily === 'trie';
  const isHashing = meta.studioFamily === 'hashing';

  const sourceElement = (
    <SourceCodePanel
      algorithmId={id}
      codeMap={adapter?.code || {}}
      activeLine={currentFrame?.codeLine || null}
    />
  );

  const controlsPanel = (
    <div className="space-y-3">
      {isBinaryTree ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            {['default', 'balanced', 'left-skewed', 'right-skewed', 'single', 'empty'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleLoadBinaryPreset(p)}
                className="px-2 py-1 rounded text-[11px] font-mono bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900"
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleLoadBinaryPreset('random')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-cyan-400 light:text-cyan-700"
            >
              <Shuffle className="w-3 h-3" /> random
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleRunOperation(meta.supportedOperations[0])}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold algolens-press"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Run {meta.name}</span>
          </button>

          <div className="space-y-1.5 pt-2 border-t border-[#2B313A] light:border-slate-200">
            <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">
              Level-Order Tree Input
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customTreeInput}
                onChange={(e) => setCustomTreeInput(e.target.value)}
                placeholder="50, 30, 70, 20, 40, null, 80"
                aria-label="Level-order tree input"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              />
              <button
                type="button"
                onClick={handleApplyCustomTree}
                className="px-3 py-1.5 rounded-md bg-[#1C2128] light:bg-slate-200 text-xs font-medium text-[#E6EDF3] light:text-slate-900 shrink-0"
              >
                Build Tree
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#2B313A] light:border-slate-200">
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={opValue}
                onChange={(e) => setOpValue(e.target.value)}
                aria-label="Node value"
                className="w-20 px-2 py-1 rounded border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              />
              <span className="text-[11px] text-[#8B949E] light:text-slate-600">
                {selectedNode ? `Selected: ${selectedNode.value}` : 'Click a node to attach children'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => handleBinaryNodeAction('add-root')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900">
                + Root
              </button>
              <button type="button" onClick={() => handleBinaryNodeAction('add-left')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900">
                + Left Child
              </button>
              <button type="button" onClick={() => handleBinaryNodeAction('add-right')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900">
                + Right Child
              </button>
              <button type="button" onClick={() => handleBinaryNodeAction('edit')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900">
                Edit Selected
              </button>
              <button type="button" onClick={() => handleBinaryNodeAction('remove-subtree')} className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-rose-500/10 border border-rose-500/30 text-rose-400 light:text-rose-700">
                <Trash2 className="w-3 h-3" /> Remove
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedOp}
              onChange={(e) => setSelectedOp(e.target.value)}
              aria-label="Select operation"
              className="flex-1 px-2.5 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
            >
              {meta.supportedOperations.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>

            {isTrie ? (
              <input
                type="text"
                value={opWord}
                onChange={(e) => setOpWord(e.target.value)}
                placeholder="lowercase word / prefix"
                aria-label="Trie word"
                className="w-36 px-2.5 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              />
            ) : isRangeQuery ? (
              <>
                <input
                  type="number"
                  value={opIndex}
                  onChange={(e) => setOpIndex(e.target.value)}
                  placeholder="L / idx"
                  aria-label="Left or index"
                  className="w-20 px-2 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                />
                {selectedOp === TreeOperationType.RANGE_QUERY && (
                  <input
                    type="number"
                    value={opRightIndex}
                    onChange={(e) => setOpRightIndex(e.target.value)}
                    placeholder="R"
                    aria-label="Right index"
                    className="w-20 px-2 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                  />
                )}
                {selectedOp === TreeOperationType.POINT_UPDATE && (
                  <input
                    type="number"
                    value={opValue}
                    onChange={(e) => setOpValue(e.target.value)}
                    placeholder="val / delta"
                    aria-label="Update value"
                    className="w-24 px-2 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                  />
                )}
              </>
            ) : (
              <>
                {selectedOp !== TreeOperationType.VALIDATE &&
                  selectedOp !== TreeOperationType.EXTRACT_ROOT &&
                  selectedOp !== TreeOperationType.DEQUEUE &&
                  selectedOp !== TreeOperationType.PEEK && (
                    <input
                      type="number"
                      value={opValue}
                      onChange={(e) => setOpValue(e.target.value)}
                      placeholder="key / value"
                      aria-label="Operation key"
                      className="w-24 px-2.5 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                    />
                  )}
                {meta.id === 'priority-queue' && selectedOp === TreeOperationType.ENQUEUE && (
                  <input
                    type="number"
                    value={opPriority}
                    onChange={(e) => setOpPriority(e.target.value)}
                    placeholder="prio"
                    aria-label="Priority"
                    className="w-16 px-2 py-1.5 rounded-md border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                  />
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleRunOperation()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold algolens-press"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Execute</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 text-xs text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {isRangeQuery && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#2B313A] light:border-slate-200">
              <input
                type="text"
                value={customTreeInput}
                onChange={(e) => setCustomTreeInput(e.target.value)}
                placeholder="Array: 2, 5, 1, 4, 9, 3"
                className="flex-1 min-w-0 px-2.5 py-1 rounded border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              />
              <button
                type="button"
                onClick={handleCustomArrayApply}
                className="px-2.5 py-1 rounded bg-[#1C2128] light:bg-slate-200 text-xs text-[#E6EDF3] light:text-slate-900"
              >
                Rebuild Array
              </button>
            </div>
          )}
        </div>
      )}

      {/* Telemetry Summary inside Inspector */}
      {currentFrame?.stats && (
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#2B313A] light:border-slate-200">
          {[
            ['Node Visits', currentFrame.stats.nodeVisits ?? 0],
            ['Comparisons', currentFrame.stats.comparisons ?? 0],
            ['Rotations / Swaps', (currentFrame.stats.rotations ?? 0) + (currentFrame.stats.swaps ?? 0)],
            ['Collisions / Probes', `${currentFrame.stats.collisions ?? 0} / ${currentFrame.stats.probes ?? 0}`],
          ].map(([label, val]) => (
            <div
              key={label}
              className="p-2 rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50"
            >
              <div className="text-[10px] font-mono uppercase text-[#8B949E] light:text-slate-600">{label}</div>
              <div className="text-xs font-mono tabular-nums font-bold text-[#E6EDF3] light:text-slate-900 mt-0.5">{val}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <WorkspaceShell
      categoryKey={meta.group === 'hashing' ? 'hashing' : 'trees'}
      categoryLabel={meta.group === 'hashing' ? 'Hashing' : 'Trees'}
      explorerPath={meta.group === 'hashing' ? '/workspace/hashing/explorer' : '/workspace/trees/explorer'}
      labPath="/workspace/trees/laboratory"
      title={meta.name}
      description={meta.description}
      badges={[meta.category]}
      timeComplexity={meta.timeComplexity}
      spaceComplexity={meta.spaceComplexity}
      headerActions={
        <label className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8B949E] light:text-slate-600 cursor-pointer px-2 py-1 rounded-md border border-[#2B313A] light:border-slate-200 bg-[#10151B] light:bg-slate-50">
          <input
            type="checkbox"
            checked={showAddresses}
            onChange={(e) => setShowAddresses(e.target.checked)}
            className="rounded border-[#30363D] accent-cyan-400"
          />
          <span>Sim Addresses</span>
        </label>
      }
      switcher={
        siblings.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Compatible algorithm switcher">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#8B949E] mr-1">
              <Layers className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
              <span>Studio:</span>
            </span>
            {siblings.map((sib) => {
              const active = sib.id === id;
              return (
                <button
                  key={sib.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchAlgorithm(sib.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-cyan-500 text-[#0D1117] font-semibold'
                      : 'bg-[#0D1117] light:bg-slate-100 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900 border border-[#2B313A] light:border-slate-200'
                  }`}
                >
                  {sib.name.replace('Binary Tree ', '').replace('Hash Table — ', '')}
                </button>
              );
            })}
          </div>
        )
      }
      notice={
        (notice || error) && (
          <div className="space-y-2">
            {notice && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-xs text-cyan-300 light:text-cyan-800">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300 light:text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )
      }
      narration={
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">{currentFrame?.description || 'Ready.'}</span>
          {lastResult?.message && (
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 light:text-emerald-700 font-mono shrink-0 text-[11px]">
              {lastResult.message}
            </span>
          )}
        </div>
      }
      canvasContent={
        isHashing ? (
          currentFrame?.snapshot?.kind === 'hashing' ? (
            <HashingStudioVisualizer frame={currentFrame} />
          ) : null
        ) : (
          <TreeStudioVisualizer
            frame={currentFrame}
            selectedNodeId={selectedNode?.id || null}
            onSelectNode={setSelectedNode}
            showAddresses={showAddresses}
            speed={speed}
          />
        )
      }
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
            setStepIndex(i =>
              Math.max(0, Math.min(frames.length - 1, i + 1))
            );
          }}
          onGoToStep={idx => {
            if (!Number.isFinite(idx)) return;

            setIsPlaying(false);
            setStepIndex(
              Math.max(
                0,
                Math.min(
                  frames.length - 1,
                  Math.trunc(idx)
                )
              )
            );
          }}
          onSpeedChange={setSpeed}
        />
      }
      secondaryCanvasContent={
        (currentFrame?.snapshot?.output?.length > 0 ||
          currentFrame?.snapshot?.recursionStack?.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentFrame?.snapshot?.output?.length > 0 && (
              <div className="p-3 rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white">
                <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600 mb-2">
                  Output Sequence
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {currentFrame.snapshot.output.map((val, i) => (
                    <span
                      key={`out-${i}-${val}`}
                      className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-xs font-mono font-bold text-cyan-300 light:text-cyan-800"
                    >
                      {val}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {currentFrame?.snapshot?.recursionStack?.length > 0 && (
              <div className="p-3 rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white">
                <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600 mb-2">
                  Recursion Call Stack
                </div>
                <div className="space-y-1">
                  {currentFrame.snapshot.recursionStack.map((rf, i) => (
                    <div
                      key={`rf-${i}-${rf.nodeId}`}
                      className="flex items-center justify-between px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 text-[11px] font-mono"
                    >
                      <span className="text-amber-300 light:text-amber-700">
                        dfs(node={rf.value}, depth={rf.depth})
                      </span>
                      <span className="text-[#8B949E]">{rf.returnVal ?? rf.pending}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      }
      inspectorPanels={[
        { id: 'controls', label: 'Controls', content: controlsPanel },
        { id: 'source', label: 'Source', content: sourceElement },
      ]}
      sourceContent={sourceElement}
      memoryContent={
        <LazyMemoryExecutionTab
          algorithmId={meta.id}
          frames={frames}
          stepIndex={stepIndex}
          onInitializeExecution={() => handleRunOperation()}
          initializeLabel="Run Operation"
        />
      }
      learnContent={
        <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 space-y-3 text-sm text-[#8B949E] light:text-slate-600">
          <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
            {meta.name} — Structural Notes
          </h2>
          <p>{meta.description}</p>
          <p className="text-xs font-mono">
            Time: {meta.timeComplexity} • Space: {meta.spaceComplexity}
          </p>
        </div>
      }
    />
  );
}
