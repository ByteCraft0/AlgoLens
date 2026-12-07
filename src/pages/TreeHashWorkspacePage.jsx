/**
 * @file TreeHashWorkspacePage.jsx
 * Unified Interactive Tree & Hashing Visualization Studio (Phase 04 Flagship).
 * Preserves the exact tree across compatible algorithm switches (e.g. Preorder -> Inorder -> Postorder -> Level-Order -> Height -> Diameter).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  GitCompare,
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
import { PlannedModulePage } from './PlannedModulePage.jsx';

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

    // Binary tree studio: auto-build initial idle/ready frame without mutating the preserved tree
    if (activeState) {
      setFrames([buildIdleTreeOrHashFrame(id, activeState, `Ready: ${meta.name} (tree preserved).`)]);
      setStepIndex(0);
    }

    const cached = getCachedTreeOrHashAdapter(id);
    if (cached) {
      setAdapter(cached);
    } else {
      loadTreeOrHashAdapter(id).then((loaded) => {
        if (active && loaded) setAdapter(loaded);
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
        category="Trees & Hashing"
        title="Unknown Module"
        description={`No tree or hashing entry found for "${id}".`}
        plannedAlgorithms={[]}
        targetPhase="Phase 04"
      />
    );
  }

  const currentFrame = frames[stepIndex] || frames[0] || null;
  const isCompleted = frames.length > 0 && stepIndex >= frames.length - 1;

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
    const params = {
      value: opValue,
      priority: opPriority,
      word: opWord,
      index: opIndex,
      left: opIndex,
      right: opRightIndex,
      key: opValue,
    };

    const res = executeTreeOrHashOperation(id, committedState, op, params);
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
    if (isPlaying) setIsPlaying(false);
    setError('');
    setLastResult(null);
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
    commitNewState(nextState, 'Applied custom level-order tree.');
    setFrames([buildIdleTreeOrHashFrame(id, nextState, 'Custom tree ready.')]);
    setStepIndex(0);
  };

  const handleBinaryNodeAction = (action) => {
    if (!committedState || meta.studioFamily !== 'binary-tree') return;
    setError('');
    const valNum = Number(opValue);
    if ((action === 'add-root' || action === 'add-left' || action === 'add-right' || action === 'edit') && !Number.isInteger(valNum)) {
      setError('Enter a valid integer value first.');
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
      if (target) target.value = valNum;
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
    commitNewState(next);
    setFrames([buildIdleTreeOrHashFrame(id, next, 'Updated binary tree structure.')]);
    setStepIndex(0);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setError('');
    setLastResult(null);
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
    const parsed = parseIntegerArrayInput(customTreeInput, meta.id === 'segment-tree' ? TREE_LIMITS.MAX_SEGMENT_ARRAY : TREE_LIMITS.MAX_FENWICK_ARRAY);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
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

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Top Breadcrumb & Lab Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/workspace/trees/explorer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Explorer</span>
          </Link>
          <span className="text-[#30363D]">/</span>
          <span className="text-xs font-mono text-indigo-400">{meta.category}</span>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8B949E] cursor-pointer">
            <input
              type="checkbox"
              checked={showAddresses}
              onChange={(e) => setShowAddresses(e.target.checked)}
              className="rounded border-[#30363D]"
            />
            <span>Sim Addresses</span>
          </label>
          <Link
            to="/workspace/trees/laboratory"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 light:text-indigo-700 border border-indigo-500/30 text-xs font-medium hover:bg-indigo-500/25"
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>Comparison Lab</span>
          </Link>
        </div>
      </div>

      {/* Prominent Compatible Algorithm Switcher (Unified Studio Flagship) */}
      {siblings.length > 1 && (
        <div className="p-2.5 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[#8B949E] px-1">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Unified Studio Switcher:</span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Compatible algorithm switcher">
            {siblings.map((sib) => {
              const active = sib.id === id;
              return (
                <button
                  key={sib.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchAlgorithm(sib.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    active
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'bg-[#0D1117] light:bg-[#F6F8FA] text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328] border border-[#30363D] light:border-[#D0D7DE]'
                  }`}
                >
                  {sib.name.replace('Binary Tree ', '').replace('Hash Table — ', '')}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#E6EDF3] light:text-[#1F2328]">
            {meta.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] mt-1">{meta.description}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-md bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E]">
            Time: <strong className="text-emerald-400">{meta.timeComplexity}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[#161B22] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E]">
            Space: <strong className="text-cyan-400">{meta.spaceComplexity}</strong>
          </span>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-xs text-indigo-300 light:text-indigo-700">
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

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Controls + Visualizer + Output */}
        <div className="xl:col-span-7 space-y-4">
          {/* Interactive Builder / Operation Controls */}
          <div className="p-3.5 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white space-y-3">
            {isBinaryTree ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {['default', 'balanced', 'left-skewed', 'right-skewed', 'single', 'empty'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleLoadBinaryPreset(p)}
                        className="px-2 py-1 rounded text-[11px] font-mono bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3]"
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleLoadBinaryPreset('random')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE] text-cyan-400"
                    >
                      <Shuffle className="w-3 h-3" /> random
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRunOperation(meta.supportedOperations[0])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Run {meta.name}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={customTreeInput}
                    onChange={(e) => setCustomTreeInput(e.target.value)}
                    placeholder="Level-order: 50, 30, 70, 20, 40, null, 80"
                    aria-label="Level-order tree input"
                    className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomTree}
                    className="px-3 py-1.5 rounded-md bg-[#21262D] light:bg-[#E2E8F0] text-xs font-medium text-[#E6EDF3] light:text-[#1F2328]"
                  >
                    Build Tree
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#30363D]/60 light:border-[#D0D7DE]/60">
                  <input
                    type="number"
                    value={opValue}
                    onChange={(e) => setOpValue(e.target.value)}
                    aria-label="Node value"
                    className="w-20 px-2 py-1 rounded border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                  />
                  <button type="button" onClick={() => handleBinaryNodeAction('add-root')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]">
                    + Root
                  </button>
                  <button type="button" onClick={() => handleBinaryNodeAction('add-left')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]">
                    + Left Child
                  </button>
                  <button type="button" onClick={() => handleBinaryNodeAction('add-right')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]">
                    + Right Child
                  </button>
                  <button type="button" onClick={() => handleBinaryNodeAction('edit')} className="px-2 py-1 rounded text-[11px] bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#8B949E] hover:text-[#E6EDF3]">
                    Edit Selected
                  </button>
                  <button type="button" onClick={() => handleBinaryNodeAction('remove-subtree')} className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-rose-500/10 border border-rose-500/30 text-rose-400">
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedOp}
                    onChange={(e) => setSelectedOp(e.target.value)}
                    aria-label="Select operation"
                    className="px-2.5 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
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
                      className="w-40 px-2.5 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                    />
                  ) : isRangeQuery ? (
                    <>
                      <input
                        type="number"
                        value={opIndex}
                        onChange={(e) => setOpIndex(e.target.value)}
                        placeholder="L / idx"
                        aria-label="Left or index"
                        className="w-20 px-2 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                      />
                      {selectedOp === TreeOperationType.RANGE_QUERY && (
                        <input
                          type="number"
                          value={opRightIndex}
                          onChange={(e) => setOpRightIndex(e.target.value)}
                          placeholder="R"
                          aria-label="Right index"
                          className="w-20 px-2 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                        />
                      )}
                      {selectedOp === TreeOperationType.POINT_UPDATE && (
                        <input
                          type="number"
                          value={opValue}
                          onChange={(e) => setOpValue(e.target.value)}
                          placeholder="val / delta"
                          aria-label="Update value"
                          className="w-24 px-2 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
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
                            className="w-28 px-2.5 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                          />
                        )}
                      {meta.id === 'priority-queue' && selectedOp === TreeOperationType.ENQUEUE && (
                        <input
                          type="number"
                          value={opPriority}
                          onChange={(e) => setOpPriority(e.target.value)}
                          placeholder="prio"
                          aria-label="Priority"
                          className="w-20 px-2.5 py-1.5 rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-xs font-mono text-[#E6EDF3] light:text-[#1F2328]"
                        />
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRunOperation()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Execute</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-[#D0D7DE] text-xs text-[#8B949E] hover:text-[#E6EDF3]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                {isRangeQuery && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#30363D]/60">
                    <input
                      type="text"
                      value={customTreeInput}
                      onChange={(e) => setCustomTreeInput(e.target.value)}
                      placeholder="Array: 2, 5, 1, 4, 9, 3"
                      className="flex-1 px-2.5 py-1 rounded border border-[#30363D] bg-[#0D1117] text-xs font-mono text-[#E6EDF3]"
                    />
                    <button
                      type="button"
                      onClick={handleCustomArrayApply}
                      className="px-2.5 py-1 rounded bg-[#21262D] text-xs text-[#E6EDF3]"
                    >
                      Rebuild Array
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Visualizer */}
          {isHashing ? (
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
          )}

          {/* Step Description & Playback */}
          <div className="p-3 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[#E6EDF3] light:text-[#1F2328]">
                {currentFrame?.description || 'Ready.'}
              </span>
              {lastResult?.message && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono shrink-0">
                  {lastResult.message}
                </span>
              )}
            </div>

            <PlaybackControls
              isPlaying={isPlaying}
              isCompleted={isCompleted}
              currentStep={stepIndex}
              totalSteps={frames.length}
              speed={speed}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onStepForward={() => {
                setIsPlaying(false);
                setStepIndex((i) => Math.min(frames.length - 1, i + 1));
              }}
              onStepBackward={() => {
                setIsPlaying(false);
                setStepIndex((i) => Math.max(0, i - 1));
              }}
              onReset={() => {
                setIsPlaying(false);
                setStepIndex(0);
              }}
              onSeek={(idx) => {
                setIsPlaying(false);
                setStepIndex(idx);
              }}
              onSpeedChange={setSpeed}
            />
          </div>

          {/* Traversal Output Chips / Queue / Recursion Stack */}
          {(currentFrame?.snapshot?.output?.length > 0 ||
            currentFrame?.snapshot?.queueIds?.length > 0 ||
            currentFrame?.snapshot?.recursionStack?.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentFrame?.snapshot?.output?.length > 0 && (
                <div className="p-3 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white">
                  <div className="text-[11px] font-mono uppercase text-[#8B949E] mb-2">Output Sequence</div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentFrame.snapshot.output.map((val, i) => (
                      <span
                        key={`out-${i}-${val}`}
                        className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-500/40 text-xs font-mono font-bold text-indigo-200 light:text-indigo-800"
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {currentFrame?.snapshot?.recursionStack?.length > 0 && (
                <div className="p-3 rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white">
                  <div className="text-[11px] font-mono uppercase text-[#8B949E] mb-2">Recursion Call Stack</div>
                  <div className="space-y-1">
                    {currentFrame.snapshot.recursionStack.map((rf, i) => (
                      <div
                        key={`rf-${i}-${rf.nodeId}`}
                        className="flex items-center justify-between px-2 py-1 rounded bg-[#0D1117] light:bg-[#F6F8FA] text-[11px] font-mono"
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
          )}

          {/* Operation Statistics */}
          {currentFrame?.stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                ['Node Visits', currentFrame.stats.nodeVisits ?? 0],
                ['Comparisons', currentFrame.stats.comparisons ?? 0],
                ['Rotations / Swaps', (currentFrame.stats.rotations ?? 0) + (currentFrame.stats.swaps ?? 0)],
                ['Collisions / Probes', `${currentFrame.stats.collisions ?? 0} / ${currentFrame.stats.probes ?? 0}`],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="p-2.5 rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white"
                >
                  <div className="text-[10px] font-mono uppercase text-[#8B949E]">{label}</div>
                  <div className="text-sm font-mono font-bold text-[#E6EDF3] light:text-[#1F2328] mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Synchronized 5-Language Source Code */}
        <div className="xl:col-span-5">
          <SourceCodePanel
            adapter={adapter}
            activeLine={currentFrame?.codeLine || 1}
          />
        </div>
      </div>
    </div>
  );
}
