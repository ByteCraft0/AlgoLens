import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { STRING_CATALOGUE } from '../algorithms/strings/catalogue.js';
import { getCachedStringAdapter, loadStringAdapter } from '../algorithms/strings/adapter.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { ExecutionBackendControl } from '../components/workspace/ExecutionBackendControl.jsx';
import { StringVisualizer } from '../components/visualizers/StringVisualizer.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { WorkspaceSkeleton } from '../components/ui/MotionPrimitives.jsx';
import { PlannedModulePage } from './PlannedModulePage.jsx';
import { recordStoredActivity } from '../services/storageService.js';

const inputClass =
  'w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-2 text-xs font-mono text-[#E6EDF3] light:text-slate-900 outline-none focus:border-cyan-500 transition-colors';

function formatCollectionInput(arr) {
  return Array.isArray(arr) ? arr.join(', ') : '';
}

function parseCollectionInput(raw) {
  if (!raw.trim()) return [];
  return raw.split(',').map((s) => s.trimStart());
}

export function StringWorkspacePage({ algorithmId: explicitId = null }) {
  const params = useParams();
  const id = explicitId || params.algorithmId || 'knuth-morris-pratt';

  const [session, setSession] = useState(null);
  const [engineState, setEngineState] = useState(null);
  const [firstInput, setFirstInput] = useState('');
  const [secondInput, setSecondInput] = useState('');
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const engine = new VisualizationEngine();
    let active = true;
    setSession(null);
    setError('');
    setNotFound(false);

    engine.subscribe((next) => {
      if (active) setEngineState(next);
    });

    const onKeyDown = (event) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest('input, textarea, select, button, [contenteditable=true]')
      ) {
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        engine.nextStep();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        engine.prevStep();
      } else if (event.key === ' ') {
        event.preventDefault();
        if (engine.isPlaying) engine.pause();
        else engine.play();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        engine.restart();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const cached = getCachedStringAdapter(id);
    const loadPromise = cached ? Promise.resolve(cached) : loadStringAdapter(id);
    loadPromise
      .then((adapter) => {
        if (!active) return;
        if (!adapter) {
          setNotFound(true);
          return;
        }
        const loaded = engine.loadAdapter(adapter);
        if (!loaded.success) {
          setError(loaded.error || 'Failed to load algorithm.');
          return;
        }
        recordStoredActivity({
          id: adapter.id,
          title: adapter.name,
          category: 'Strings',
        });
        setSession({ adapter, engine });
        if (adapter.inputSchema === 'collection') {
          setFirstInput(formatCollectionInput(adapter.defaultInput[0]));
          setSecondInput('');
        } else {
          setFirstInput(adapter.defaultInput[0] ?? '');
          setSecondInput(adapter.defaultInput[1] ?? '');
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Failed to load string algorithm.');
      });

    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
      engine.destroy();
    };
  }, [id]);

  if (notFound) {
    return (
      <PlannedModulePage
        category="String Algorithms"
        title={`Unknown String Algorithm: ${id}`}
        description="The requested string algorithm ID was not found in the Phase 02.4 curriculum."
        plannedAlgorithms={[]}
        targetPhase="Phase 02.4 — String Algorithms"
      />
    );
  }

  if (!session || !engineState) {
    return error ? (
      <main className="mx-auto max-w-7xl p-6">
        <p role="alert" className="text-sm font-mono text-rose-400">
          {error}
        </p>
      </main>
    ) : (
      <WorkspaceSkeleton />
    );
  }

  const { adapter, engine } = session;
  const frame = engineState.currentFrame;

  function applyInputs(args) {
    const res = engine.setInput(args);
    setError(res.success ? '' : res.error);
  }

  function handleRun(event) {
    event.preventDefault();
    if (adapter.inputSchema === 'collection') {
      applyInputs([parseCollectionInput(firstInput)]);
    } else if (adapter.inputSchema === 'single') {
      applyInputs([firstInput]);
    } else {
      applyInputs([firstInput, secondInput]);
    }
  }

  function handlePresetChange(event) {
    const preset = adapter.presets[Number(event.target.value)];
    if (!preset) return;
    if (adapter.inputSchema === 'collection') {
      setFirstInput(formatCollectionInput(preset.args[0]));
      applyInputs([preset.args[0]]);
    } else if (adapter.inputSchema === 'single') {
      setFirstInput(preset.args[0]);
      applyInputs([preset.args[0]]);
    } else {
      setFirstInput(preset.args[0]);
      setSecondInput(preset.args[1]);
      applyInputs([preset.args[0], preset.args[1]]);
    }
    event.target.value = '';
  }

  const customOps = frame?.stats?.custom || {};
  const sourceElement = (
    <SourceCodePanel
      algorithmId={id}
      codeMap={adapter.code}
      activeLine={frame?.metadata?.codeLines}
    />
  );

  const controlsPanel = (
    <div className="space-y-4">
      <form onSubmit={handleRun} className="space-y-3">
        <label className="grid gap-1 text-xs">
          <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
            {adapter.inputLabels[0]}
          </span>
          <input
            aria-label={adapter.inputLabels[0]}
            className={inputClass}
            value={firstInput}
            onChange={(e) => setFirstInput(e.target.value)}
          />
        </label>

        {adapter.inputSchema === 'pair' && (
          <label className="grid gap-1 text-xs">
            <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
              {adapter.inputLabels[1]}
            </span>
            <input
              aria-label={adapter.inputLabels[1]}
              className={inputClass}
              value={secondInput}
              onChange={(e) => setSecondInput(e.target.value)}
            />
          </label>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-4 py-2 text-xs font-semibold text-[#0D1117] algolens-press"
          >
            Run
          </button>

          <select
            aria-label="Input preset"
            className="rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-2 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
            defaultValue=""
            onChange={handlePresetChange}
          >
            <option value="" disabled>Presets</option>
            {adapter.presets.map((preset, idx) => (
              <option key={preset.label} value={idx}>{preset.label}</option>
            ))}
          </select>
        </div>
      </form>

      <div className="pt-3 border-t border-[#2B313A] light:border-slate-200 space-y-2 text-xs">
        <div className="text-[11px] font-mono uppercase text-[#8B949E] light:text-slate-600">
          Operation Statistics
        </div>
        <div className="flex flex-wrap gap-1.5 font-mono tabular-nums text-[11px]">
          <span className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200">
            Comparisons: {frame?.stats?.comparisons ?? 0}
          </span>
          <span className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200">
            Writes: {frame?.stats?.writes ?? 0}
          </span>
          {Object.entries(customOps).map(([k, v]) => (
            <span key={k} className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200">
              {k}: {v}
            </span>
          ))}
        </div>
      </div>

      <ExecutionBackendControl
        algorithmId={id}
        input={{
          text: engineState?.input?.[0] ?? adapter.defaultInput[0],
          pattern: engineState?.input?.[1] ?? adapter.defaultInput[1],
        }}
      />
    </div>
  );

  const learnElement = (
    <section className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 space-y-3 text-sm leading-relaxed text-[#E6EDF3] light:text-slate-800">
      <h2 className="text-base font-semibold">Educational Notes &amp; Common Mistakes</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono bg-[#0D1117] light:bg-slate-50 p-3 rounded-lg border border-[#2B313A] light:border-slate-200">
        <div>Preprocessing: {adapter.complexity.preprocessing}</div>
        <div>Searching: {adapter.complexity.searching}</div>
        <div>Best / Avg / Worst: {adapter.complexity.best} | {adapter.complexity.average} | {adapter.complexity.worst}</div>
        <div>Aux / Output: {adapter.complexity.auxiliary} | {adapter.complexity.output}</div>
      </div>
      <p className="text-xs sm:text-sm"><strong>Core Idea:</strong> {adapter.coreIdea}</p>
      <p className="text-xs sm:text-sm"><strong>Invariant:</strong> {adapter.invariant}</p>
      <p className="text-xs sm:text-sm"><strong>Why It Works:</strong> {adapter.whyItWorks}</p>
      <p className="text-xs sm:text-sm"><strong>Use Cases:</strong> {adapter.useCases}</p>
      <p className="text-xs sm:text-sm"><strong>Limitations:</strong> {adapter.limitations}</p>
      <div className="text-xs sm:text-sm">
        <strong>Common Mistakes:</strong>
        <ul className="list-disc pl-5 mt-1 space-y-0.5 text-[#8B949E] light:text-slate-600">
          {adapter.commonMistakes.map((mistake) => (
            <li key={mistake}>{mistake}</li>
          ))}
        </ul>
      </div>
      <div className="pt-2 border-t border-[#2B313A] light:border-slate-200 flex flex-wrap gap-3 text-xs">
        <span className="text-[#8B949E]">Related:</span>
        {STRING_CATALOGUE.filter((other) => other.id !== id && other.category === adapter.category)
          .slice(0, 3)
          .map((other) => (
            <Link key={other.id} className="text-cyan-400 light:text-cyan-700 hover:underline" to={`/workspace/strings/${other.slug}`}>
              {other.name}
            </Link>
          ))}
      </div>
    </section>
  );

  return (
    <WorkspaceShell
      categoryKey="strings"
      categoryLabel="Strings"
      explorerPath="/workspace/strings/explorer"
      labPath="/workspace/strings/compare"
      title={adapter.name}
      description={adapter.description}
      badges={[adapter.category, adapter.technique]}
      timeComplexity={adapter.complexity.average}
      spaceComplexity={adapter.complexity.auxiliary}
      notice={
        error && (
          <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 light:text-rose-700">
            {error}
          </p>
        )
      }
      narration={frame?.explanation || 'Ready'}
      canvasContent={<StringVisualizer frame={frame} />}
      playbackControls={
        <PlaybackControls
          isPlaying={engineState.isPlaying}
          isCompleted={engineState.isCompleted}
          status={engineState.status}
          currentStep={engineState.stepIndex}
          totalSteps={engineState.totalSteps}
          speed={engineState.speed}
          onTogglePlay={() => (engineState.isPlaying ? engine.pause() : engine.play())}
          onRestart={() => engine.restart()}
          onPrevStep={() => engine.prevStep()}
          onNextStep={() => engine.nextStep()}
          onGoToStep={(step) => engine.goToStep(step)}
          onSpeedChange={(spd) => engine.setSpeed(spd)}
        />
      }
      inspectorPanels={[
        { id: 'controls', label: 'Controls', content: controlsPanel },
        { id: 'source', label: 'Source', content: sourceElement },
      ]}
      sourceContent={sourceElement}
      learnContent={learnElement}
    />
  );
}

export default StringWorkspacePage;
