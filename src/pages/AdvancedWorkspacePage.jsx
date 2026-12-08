/**
 * @file AdvancedWorkspacePage.jsx
 * Unified Phase 06 Advanced Algorithms Workspace (Recursion, Backtracking, Greedy, DP).
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, Scale, Info } from 'lucide-react';
import { ADVANCED_INDEX } from '../algorithms/advanced/advancedIndex.js';
import { getAdvancedAlgorithmById } from '../algorithms/advanced/advancedCatalogue.js';
import { createAdvancedAdapter } from '../algorithms/advanced/advancedSourceAdapter.js';
import {
  AdvancedAlgorithmId,
  DEFAULT_ADVANCED_INPUTS,
  getCompatibilityNotice,
} from '../algorithms/advanced/contracts.js';
import { runAdvancedAlgorithm } from '../algorithms/advanced/operations.js';
import { useAdvancedStudio } from '../context/AdvancedStudioContext.jsx';
import AdvancedStudioVisualizer from '../components/visualizers/AdvancedStudioVisualizer.jsx';

const LANG_TABS = [
  { key: 'c', label: 'C99' },
  { key: 'cpp', label: 'C++17' },
  { key: 'python', label: 'Python' },
  { key: 'javascript', label: 'JavaScript' },
  { key: 'java', label: 'Java' },
];

export default function AdvancedWorkspacePage({ algorithmId: propAlgId }) {
  const params = useParams();
  const navigate = useNavigate();
  const activeId = propAlgId || params.algorithmId || AdvancedAlgorithmId.FIB_RECURSION;
  const entry = getAdvancedAlgorithmById(activeId) || ADVANCED_INDEX[0];

  const studio = useAdvancedStudio();
  const [prevAlgId, setPrevAlgId] = useState(null);
  const [inputState, setInputState] = useState(() => DEFAULT_ADVANCED_INPUTS[entry.id] || {});
  const [jsonText, setJsonText] = useState(() => JSON.stringify(DEFAULT_ADVANCED_INPUTS[entry.id] || {}, null, 2));
  const [inputError, setInputError] = useState(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(500);
  const [activeLang, setActiveLang] = useState('c');
  const [sources, setSources] = useState({});

  useEffect(() => {
    const saved = studio?.getCompatibleInput(entry.id);
    const nextInput = saved?.input || DEFAULT_ADVANCED_INPUTS[entry.id] || {};
    if (saved?.algorithmId && saved.algorithmId !== entry.id) {
      setPrevAlgId(saved.algorithmId);
    } else {
      setPrevAlgId(null);
    }
    setInputState(nextInput);
    setJsonText(JSON.stringify(nextInput, null, 2));
    setInputError(null);
    setStepIndex(0);
    setIsPlaying(false);
  }, [entry.id, studio]);

  useEffect(() => {
    let cancelled = false;
    const adapter = createAdvancedAdapter(entry.id);
    if (!adapter) return;
    adapter.loadSources().then((loaded) => {
      if (!cancelled) setSources(loaded || {});
    });
    return () => {
      cancelled = true;
    };
  }, [entry.id]);

  const execution = useMemo(() => runAdvancedAlgorithm(entry.id, inputState), [entry.id, inputState]);
  const frames = execution.frames || [];
  const clampedStep = Math.min(stepIndex, Math.max(0, frames.length - 1));
  const currentFrame = frames[clampedStep] || null;

  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return undefined;
    if (clampedStep >= frames.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setStepIndex((i) => Math.min(frames.length - 1, i + 1));
    }, speedMs);
    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, frames.length, speedMs]);

  const handleApplyInput = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const testRun = runAdvancedAlgorithm(entry.id, parsed);
      if (!testRun.valid) {
        setInputError(testRun.error);
        return;
      }
      setInputState(parsed);
      studio?.saveCompatibleInput(entry.id, parsed);
      setInputError(null);
      setStepIndex(0);
      setIsPlaying(false);
    } catch {
      setInputError('Invalid JSON input format.');
    }
  };

  const handleResetDefault = () => {
    const def = DEFAULT_ADVANCED_INPUTS[entry.id] || {};
    setInputState(def);
    setJsonText(JSON.stringify(def, null, 2));
    setInputError(null);
    setStepIndex(0);
    setIsPlaying(false);
  };

  const compatNotice = getCompatibilityNotice(prevAlgId, entry.id);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 text-[#E6EDF3]">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#30363D] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#8B949E]">
            <Link to="/workspace/advanced/explorer" className="hover:text-[#58A6FF]">
              Advanced Explorer
            </Link>
            <span>/</span>
            <span className="text-[#58A6FF]">{entry.category}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{entry.name}</h1>
          <p className="text-sm text-[#8B949E] mt-1">{entry.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select advanced algorithm"
            value={entry.id}
            onChange={(e) => {
              studio?.saveCompatibleInput(entry.id, inputState);
              navigate(`/workspace/advanced/${e.target.value}`);
            }}
            className="px-3 py-2 rounded-lg bg-[#161B22] border border-[#30363D] text-xs font-mono text-[#E6EDF3]"
          >
            {ADVANCED_INDEX.map((item) => (
              <option key={item.id} value={item.id}>
                {item.category} • {item.name}
              </option>
            ))}
          </select>
          <Link
            to="/workspace/advanced/compare"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161B22] border border-[#30363D] hover:border-[#58A6FF] text-xs font-mono"
          >
            <Scale className="w-3.5 h-3.5 text-indigo-400" />
            Compare Lab
          </Link>
          <span className="px-2.5 py-1.5 rounded-lg bg-[#161B22] border border-[#30363D] text-xs font-mono text-[#34D399]">
            Time: {entry.timeComplexity} | Space: {entry.spaceComplexity}
          </span>
        </div>
      </div>

      {compatNotice && (
        <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3 flex items-center gap-2.5 text-xs font-mono text-indigo-200">
          <Info className="w-4 h-4 shrink-0 text-indigo-400" />
          <span>{compatNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {entry.id === AdvancedAlgorithmId.FIB_DP && (
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-[#8B949E]">DP Strategy:</span>
              {['tabulation', 'memoization'].map((strat) => (
                <button
                  key={strat}
                  type="button"
                  onClick={() => {
                    const next = { ...inputState, strategy: strat };
                    setInputState(next);
                    setJsonText(JSON.stringify(next, null, 2));
                    setStepIndex(0);
                    setIsPlaying(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg border capitalize ${
                    (inputState.strategy || 'tabulation') === strat
                      ? 'bg-[#21262D] border-[#58A6FF] text-[#58A6FF]'
                      : 'bg-[#161B22] border-[#30363D] text-[#8B949E]'
                  }`}
                >
                  {strat}
                </button>
              ))}
            </div>
          )}

          <AdvancedStudioVisualizer frame={currentFrame} />

          {/* Playback Controls */}
          <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  disabled={clampedStep <= 0}
                  className="p-2 rounded-lg border border-[#30363D] bg-[#0D1117] hover:border-[#58A6FF] disabled:opacity-40"
                  title="Previous step"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  disabled={frames.length <= 1}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#238636] hover:bg-[#2EA043] text-white text-xs font-mono font-semibold disabled:opacity-40"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.min(frames.length - 1, i + 1))}
                  disabled={clampedStep >= frames.length - 1}
                  className="p-2 rounded-lg border border-[#30363D] bg-[#0D1117] hover:border-[#58A6FF] disabled:opacity-40"
                  title="Next step"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStepIndex(0);
                    setIsPlaying(false);
                  }}
                  className="p-2 rounded-lg border border-[#30363D] bg-[#0D1117] hover:border-[#58A6FF]"
                  title="Reset playback"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono">
                <label className="flex items-center gap-1.5 text-[#8B949E]">
                  Speed:
                  <select
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-[#0D1117] border border-[#30363D] text-[#E6EDF3]"
                  >
                    <option value={850}>0.5x</option>
                    <option value={500}>1x</option>
                    <option value={220}>2x</option>
                  </select>
                </label>
                <span className="text-[#8B949E]">
                  Step {frames.length > 0 ? clampedStep + 1 : 0} / {frames.length}
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-[#0D1117] border border-[#30363D] px-3 py-2 text-xs font-mono text-[#79C0FF]">
              {execution.error || currentFrame?.message || 'Ready.'}
            </div>
          </div>
        </div>

        {/* Right: Input Configuration */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Input Configuration (JSON)</h2>
              <button
                type="button"
                onClick={handleResetDefault}
                className="text-xs font-mono text-[#8B949E] hover:text-[#58A6FF]"
              >
                Reset Default
              </button>
            </div>
            <textarea
              rows={9}
              aria-label="Algorithm input JSON"
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-mono text-[#E6EDF3]"
            />
            {inputError && <div className="text-xs font-mono text-red-400">{inputError}</div>}
            <button
              type="button"
              onClick={handleApplyInput}
              className="w-full px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-xs font-mono font-semibold"
            >
              Apply Input &amp; Re-run
            </button>

            {execution.summary && (
              <div className="pt-2 border-t border-[#30363D] text-xs font-mono space-y-1">
                <div className="text-[#8B949E] uppercase text-[10px]">Final Summary</div>
                <pre className="p-2 rounded bg-[#0D1117] border border-[#21262D] text-[11px] overflow-x-auto max-h-48">
                  {JSON.stringify(execution.summary, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5-Language Code Viewer */}
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#30363D] bg-[#0D1117]">
          <span className="text-xs font-mono text-[#8B949E]">Canonical Reference Implementation</span>
          <div className="flex gap-1">
            {LANG_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveLang(tab.key)}
                className={`px-2.5 py-1 rounded text-xs font-mono ${
                  activeLang === tab.key
                    ? 'bg-[#21262D] text-[#58A6FF] border border-[#30363D]'
                    : 'text-[#8B949E] hover:text-[#E6EDF3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <pre className="p-4 text-xs font-mono overflow-x-auto text-[#E6EDF3] max-h-96">
          <code>{sources[activeLang] || '// Loading implementation...'}</code>
        </pre>
      </div>
    </div>
  );
}
