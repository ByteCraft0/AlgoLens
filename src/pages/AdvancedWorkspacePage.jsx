/**
 * @file AdvancedWorkspacePage.jsx
 * Unified Phase 06 Advanced Algorithms Workspace (Recursion, Backtracking, Greedy, DP)
 * integrated into The Instrument Bench WorkspaceShell.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Info } from 'lucide-react';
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
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { LazyMemoryExecutionTab } from '../components/hardware/LazyMemoryExecutionTab.jsx';
import { AdvancedInputConfigPanel } from '../components/workspace/AdvancedInputConfigPanel.jsx';
import { recordStoredActivity } from '../services/storageService.js';

export default function AdvancedWorkspacePage({ algorithmId: propAlgId }) {
  const params = useParams();
  const navigate = useNavigate();
  const activeId = propAlgId || params.algorithmId || AdvancedAlgorithmId.FIB_RECURSION;
  const entry = getAdvancedAlgorithmById(activeId) || ADVANCED_INDEX[0];

  const studio = useAdvancedStudio();
  const [prevAlgId, setPrevAlgId] = useState(null);
  const [inputState, setInputState] = useState(() => DEFAULT_ADVANCED_INPUTS[entry.id] || {});
  const [inputError, setInputError] = useState(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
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
    setInputError(null);
    setStepIndex(0);
    setIsPlaying(false);

    recordStoredActivity({
      id: entry.id,
      title: entry.name,
      category: `Advanced • ${entry.category}`,
    });
  }, [entry.id, entry.name, entry.category, studio]);

  useEffect(() => {
    let cancelled = false;
    setSources({});
    const adapter = createAdvancedAdapter(entry.id);
    if (!adapter) return undefined;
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
  const isCompleted = frames.length > 1 && clampedStep >= frames.length - 1;
  const playbackStatus = isPlaying
    ? 'playing'
    : isCompleted
      ? 'completed'
      : clampedStep > 0
        ? 'paused'
        : 'ready';

  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return undefined;
    if (clampedStep >= frames.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const intervalMs = Math.max(100, Math.round(520 / speed));
    const timer = setTimeout(() => {
      setStepIndex((i) => Math.min(frames.length - 1, i + 1));
    }, intervalMs);
    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, frames.length, speed]);

  const handleApplyStructuredInput = (candidateInput) => {
    const testRun = runAdvancedAlgorithm(entry.id, candidateInput);
    if (!testRun.valid) {
      setInputError(testRun.error);
      return;
    }
    setInputState(candidateInput);
    studio?.saveCompatibleInput(entry.id, candidateInput);
    setInputError(null);
    setStepIndex(0);
    setIsPlaying(false);
  };

  const handleResetDefault = () => {
    const def = DEFAULT_ADVANCED_INPUTS[entry.id] || {};
    setInputState(def);
    setInputError(null);
    setStepIndex(0);
    setIsPlaying(false);
  };

  const compatNotice = getCompatibilityNotice(prevAlgId, entry.id);

  const sourceElement = (
    <SourceCodePanel
      algorithmId={entry.id}
      codeMap={sources}
      activeLine={currentFrame?.codeLine || null}
    />
  );

  const controlsPanel = (
    <div className="space-y-4">
      <AdvancedInputConfigPanel
        algorithmId={entry.id}
        value={inputState}
        error={inputError}
        onApply={handleApplyStructuredInput}
        onReset={handleResetDefault}
      />

      {execution.summary && (
        <div className="pt-3 border-t border-[#2B313A] light:border-slate-200 text-xs font-mono space-y-1.5">
          <div className="text-[#8B949E] light:text-slate-600 uppercase text-[10px]">
            Final Execution Summary
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {Object.entries(execution.summary).map(([k, v]) => (
              <div
                key={k}
                className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200"
              >
                <span className="text-[#8B949E] light:text-slate-600">{k}</span>
                <span className="text-[#E6EDF3] light:text-slate-900 font-semibold text-right break-all">
                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <WorkspaceShell
      categoryKey="advanced"
      categoryLabel="Advanced Algorithms"
      explorerPath="/workspace/advanced/explorer"
      labPath="/workspace/advanced/compare"
      title={entry.name}
      description={entry.description}
      badges={[entry.category]}
      timeComplexity={entry.timeComplexity}
      spaceComplexity={entry.spaceComplexity}
      switcher={
        <select
          aria-label="Select advanced algorithm"
          value={entry.id}
          onChange={(e) => {
            studio?.saveCompatibleInput(entry.id, inputState);
            navigate(`/workspace/advanced/${e.target.value}`);
          }}
          className="px-3 py-1.5 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        >
          {ADVANCED_INDEX.map((item) => (
            <option key={item.id} value={item.id}>
              {item.category} • {item.name}
            </option>
          ))}
        </select>
      }
      notice={
        compatNotice && (
          <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3 flex items-center gap-2.5 text-xs font-mono text-indigo-200 light:text-indigo-900">
            <Info className="w-4 h-4 shrink-0 text-indigo-400 light:text-indigo-700" />
            <span>{compatNotice}</span>
          </div>
        )
      }
      narration={execution.error || currentFrame?.message || 'Ready.'}
      canvasContent={
        <div className="space-y-3">
          {entry.id === AdvancedAlgorithmId.FIB_DP && (
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-[#8B949E] light:text-slate-600">DP Strategy:</span>
              {['tabulation', 'memoization'].map((strat) => (
                <button
                  key={strat}
                  type="button"
                  onClick={() => {
                    const next = { ...inputState, strategy: strat };
                    setInputState(next);
                    setStepIndex(0);
                    setIsPlaying(false);
                  }}
                  className={`px-3 py-1 rounded-lg border capitalize transition-colors ${
                    (inputState.strategy || 'tabulation') === strat
                      ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 light:text-cyan-800 font-semibold'
                      : 'bg-[#141920] light:bg-white border-[#2B313A] light:border-slate-300 text-[#8B949E] light:text-slate-600'
                  }`}
                >
                  {strat}
                </button>
              ))}
            </div>
          )}

          <AdvancedStudioVisualizer frame={currentFrame} />
        </div>
      }
      playbackControls={
        <PlaybackControls
          isPlaying={isPlaying}
          isCompleted={isCompleted}
          status={playbackStatus}
          currentStep={clampedStep}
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
      inspectorPanels={[
        { id: 'controls', label: 'Controls', content: controlsPanel },
        { id: 'source', label: 'Source', content: sourceElement },
      ]}
      sourceContent={sourceElement}
      memoryContent={
        <LazyMemoryExecutionTab
          algorithmId={entry.id}
          frames={frames}
          stepIndex={clampedStep}
        />
      }
      learnContent={
        <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 space-y-2.5 text-sm text-[#8B949E] light:text-slate-600">
          <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
            {entry.name} — Paradigm Notes
          </h2>
          <p>{entry.description}</p>
          <p className="text-xs font-mono">
            Time: {entry.timeComplexity} • Space: {entry.spaceComplexity}
          </p>
        </div>
      }
    />
  );
}
