import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { STRING_CATALOGUE } from '../algorithms/strings/catalogue.js';
import { getCachedStringAdapter, loadStringAdapter } from '../algorithms/strings/adapter.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { ExecutionBackendControl } from '../components/workspace/ExecutionBackendControl.jsx';
import { StringVisualizer } from '../components/visualizers/StringVisualizer.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { PlannedModulePage } from './PlannedModulePage.jsx';

const inputClass =
  'rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors';
const surface =
  'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
const muted = 'text-[#8B949E] light:text-[#656D76]';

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
    return (
      <main className="mx-auto max-w-7xl p-6">
        <p role="status" className="text-sm font-mono text-[#8B949E]">
          {error || 'Loading string algorithm workspace...'}
        </p>
      </main>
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

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to="/workspace/strings/explorer">
          &larr; String Explorer
        </Link>
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to="/workspace/strings/compare">
          String Comparison Laboratory
        </Link>
      </nav>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 light:text-indigo-700">
            {adapter.category}
          </span>
          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 light:text-cyan-700">
            {adapter.technique}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold">{adapter.name}</h1>
        <p className={`text-sm ${muted}`}>{adapter.description}</p>
      </header>

      <form onSubmit={handleRun} className={`${surface} p-4 flex flex-wrap items-end gap-3`}>
        <label className="grid gap-1 text-xs flex-1 min-w-52">
          <span className={muted}>{adapter.inputLabels[0]}</span>
          <input
            aria-label={adapter.inputLabels[0]}
            className={inputClass}
            value={firstInput}
            onChange={(e) => setFirstInput(e.target.value)}
          />
        </label>

        {adapter.inputSchema === 'pair' && (
          <label className="grid gap-1 text-xs flex-1 min-w-44">
            <span className={muted}>{adapter.inputLabels[1]}</span>
            <input
              aria-label={adapter.inputLabels[1]}
              className={inputClass}
              value={secondInput}
              onChange={(e) => setSecondInput(e.target.value)}
            />
          </label>
        )}

        <button
          type="submit"
          className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-sm font-semibold text-white transition-colors"
        >
          Run
        </button>

        <select
          aria-label="Input preset"
          className={inputClass}
          defaultValue=""
          onChange={handlePresetChange}
        >
          <option value="" disabled>Choose preset</option>
          {adapter.presets.map((preset, idx) => (
            <option key={preset.label} value={idx}>{preset.label}</option>
          ))}
        </select>
      </form>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </p>
      )}

      <ExecutionBackendControl
        algorithmId={id}
        input={{
          text: engineState?.input?.[0] ?? adapter.defaultInput[0],
          pattern: engineState?.input?.[1] ?? adapter.defaultInput[1],
        }}
      />

      <PlaybackControls
        isPlaying={engineState.isPlaying}
        isCompleted={engineState.isCompleted}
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

      <StringVisualizer frame={frame} />

      <div className="grid gap-4 md:grid-cols-2">
        <section className={`${surface} p-4 space-y-2 text-xs`}>
          <h2 className="text-sm font-semibold">Operation Statistics</h2>
          <div className="flex flex-wrap gap-2 font-mono">
            <span className="px-2 py-1 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
              Comparisons: {frame?.stats?.comparisons ?? 0}
            </span>
            <span className="px-2 py-1 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
              Table/Output Writes: {frame?.stats?.writes ?? 0}
            </span>
            {Object.entries(customOps).map(([k, v]) => (
              <span key={k} className="px-2 py-1 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                {k}: {v}
              </span>
            ))}
          </div>
        </section>

        <section className={`${surface} p-4 space-y-1.5 text-xs`}>
          <h2 className="text-sm font-semibold">Complexity Breakdown</h2>
          <p><span className={muted}>Preprocessing:</span> <span className="font-mono">{adapter.complexity.preprocessing}</span></p>
          <p><span className={muted}>Searching / Execution:</span> <span className="font-mono">{adapter.complexity.searching}</span></p>
          <p><span className={muted}>Best / Average / Worst:</span> <span className="font-mono">{adapter.complexity.best} | {adapter.complexity.average} | {adapter.complexity.worst}</span></p>
          <p><span className={muted}>Auxiliary / Output Space:</span> <span className="font-mono">{adapter.complexity.auxiliary} | {adapter.complexity.output}</span></p>
        </section>
      </div>

      <section className={`${surface} p-4 space-y-2 text-xs leading-relaxed`}>
        <h2 className="text-sm font-semibold">Educational Notes &amp; Common Mistakes</h2>
        <p><strong>Core Idea:</strong> {adapter.coreIdea}</p>
        <p><strong>Invariant:</strong> {adapter.invariant}</p>
        <p><strong>Why It Works:</strong> {adapter.whyItWorks}</p>
        <p><strong>Use Cases:</strong> {adapter.useCases}</p>
        <p><strong>Limitations:</strong> {adapter.limitations}</p>
        <div>
          <strong>Common Mistakes:</strong>
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            {adapter.commonMistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </div>
        <div className="pt-2 border-t border-[#30363D] light:border-[#D0D7DE] flex flex-wrap gap-3">
          <span className={muted}>Related:</span>
          {STRING_CATALOGUE.filter((other) => other.id !== id && other.category === adapter.category)
            .slice(0, 3)
            .map((other) => (
              <Link key={other.id} className="text-indigo-400 light:text-indigo-700 hover:underline" to={`/workspace/strings/${other.slug}`}>
                {other.name}
              </Link>
            ))}
        </div>
      </section>

      <SourceCodePanel algorithmId={id} codeMap={adapter.code} activeLine={frame?.metadata?.codeLines} />
    </main>
  );
}

export default StringWorkspacePage;
