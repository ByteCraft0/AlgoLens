import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { STRING_CATALOGUE, StringCategory } from '../algorithms/strings/catalogue.js';
import { loadStringAdapter } from '../algorithms/strings/adapter.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { validateFrames } from '../engine/frameValidator.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { StringVisualizer } from '../components/visualizers/StringVisualizer.jsx';

const surface = 'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
const muted = 'text-[#8B949E] light:text-[#656D76]';
const inputClass =
  'w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] p-2.5 text-sm outline-none focus:border-indigo-500';

const PATTERN_ALGOS = STRING_CATALOGUE.filter((a) => a.category === StringCategory.PATTERN_MATCHING);
const PALINDROME_ALGOS = STRING_CATALOGUE.filter(
  (a) => a.id === 'manachers-algorithm' || a.id === 'longest-palindromic-substring'
);

export function StringLaboratoryPage() {
  const [mode, setMode] = useState('pattern-cohort');
  const [ids, setIds] = useState(['knuth-morris-pratt', 'boyer-moore']);
  const [sharedFirst, setSharedFirst] = useState('ababcabcabababd');
  const [sharedSecond, setSharedSecond] = useState('ababd');
  const [session, setSession] = useState(null);
  const [engineState, setEngineState] = useState(null);
  const [error, setError] = useState('');

  const eligiblePool =
    mode === 'pattern-cohort'
      ? PATTERN_ALGOS
      : mode === 'palindrome-cohort'
        ? PALINDROME_ALGOS
        : STRING_CATALOGUE;

  useEffect(() => {
    const engine = new VisualizationEngine();
    let active = true;
    setSession(null);
    setEngineState(null);
    setError('');

    engine.subscribe((next) => {
      if (active) setEngineState(next);
    });

    Promise.all(ids.map(loadStringAdapter))
      .then((adapters) => {
        if (!active) return;
        const traces = adapters.map((adapter) => {
          if (!adapter) throw new Error('Unknown string algorithm.');
          const args =
            mode === 'pattern-cohort'
              ? [sharedFirst, sharedSecond]
              : mode === 'palindrome-cohort'
                ? [sharedFirst]
                : adapter.defaultInput;
          const validation = adapter.validateInput(args);
          if (!validation.isValid) throw new Error(`${adapter.name}: ${validation.error}`);
          const t0 = performance.now();
          const frames = validateFrames(adapter.generateFrames(args));
          return {
            adapter,
            frames,
            traceGenerationMs: performance.now() - t0,
          };
        });

        const longest = traces.reduce((a, b) => (a.frames.length >= b.frames.length ? a : b));
        const loaded = engine.loadAdapter(longest.adapter);
        if (!loaded.success) throw new Error(loaded.error);
        if (mode !== 'explore') {
          const sharedArgs = mode === 'pattern-cohort' ? [sharedFirst, sharedSecond] : [sharedFirst];
          engine.setInput(sharedArgs);
        }
        setSession({ engine, traces });
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Failed to run comparison laboratory.');
      });

    return () => {
      active = false;
      engine.destroy();
    };
  }, [ids, mode, sharedFirst, sharedSecond]);

  function handleModeChange(nextMode) {
    session?.engine?.destroy();
    setMode(nextMode);
    setError('');
    if (nextMode === 'pattern-cohort') {
      setIds(['knuth-morris-pratt', 'boyer-moore']);
      setSharedFirst('ababcabcabababd');
      setSharedSecond('ababd');
    } else if (nextMode === 'palindrome-cohort') {
      setIds(['manachers-algorithm', 'longest-palindromic-substring']);
      setSharedFirst('babad');
      setSharedSecond('');
    } else {
      setIds(['knuth-morris-pratt', 'manachers-algorithm']);
    }
  }

  function handleSelectParticipant(index, nextId) {
    if (ids.some((existing, idx) => idx !== index && existing === nextId)) {
      setError('Each participant slot must select a distinct algorithm.');
      return;
    }
    setError('');
    setIds((prev) => prev.map((v, idx) => (idx === index ? nextId : v)));
  }

  function addParticipant() {
    if (ids.length >= 3) return;
    const next = eligiblePool.find((candidate) => !ids.includes(candidate.id));
    if (!next) return;
    setIds((prev) => [...prev, next.id]);
  }

  function removeParticipant() {
    if (ids.length <= 1) return;
    setIds((prev) => prev.slice(0, -1));
  }

  const currentStep = engineState?.stepIndex ?? 0;

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to="/workspace/strings/explorer">
          &larr; String Explorer
        </Link>
      </nav>

      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-400 light:text-indigo-700">
          Phase 02.4 / Comparison Laboratory
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold">String Comparison Laboratory</h1>
        <p className={`text-sm ${muted}`}>
          Compare compatible pattern-matching or palindrome algorithms on shared inputs, or explore up to 3 string algorithms independently.
          Timings reflect browser visualization trace generation, not native benchmarks.
        </p>
      </header>

      <section className={`${surface} p-4 space-y-4`}>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="space-y-1 text-xs">
            <span className={muted}>Laboratory Mode</span>
            <select
              aria-label="Laboratory mode"
              className={inputClass}
              value={mode}
              onChange={(e) => handleModeChange(e.target.value)}
            >
              <option value="pattern-cohort">Cohort A — Pattern Matching (Shared Text &amp; Pattern)</option>
              <option value="palindrome-cohort">Cohort B — Palindrome Searching (Shared Text)</option>
              <option value="explore">Independent Exploration (Own Default Inputs)</option>
            </select>
          </label>

          {mode !== 'explore' && (
            <label className="space-y-1 text-xs">
              <span className={muted}>Shared Text</span>
              <input
                aria-label="Shared Text"
                className={inputClass}
                value={sharedFirst}
                onChange={(e) => setSharedFirst(e.target.value)}
              />
            </label>
          )}

          {mode === 'pattern-cohort' && (
            <label className="space-y-1 text-xs">
              <span className={muted}>Shared Pattern</span>
              <input
                aria-label="Shared Pattern"
                className={inputClass}
                value={sharedSecond}
                onChange={(e) => setSharedSecond(e.target.value)}
              />
            </label>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ids.map((selectedId, index) => (
            <label key={`${index}-${selectedId}`} className="space-y-1 text-xs">
              <span className={muted}>Participant {index + 1}</span>
              <select
                aria-label={`Participant ${index + 1}`}
                className={inputClass}
                value={selectedId}
                onChange={(e) => handleSelectParticipant(index, e.target.value)}
              >
                {eligiblePool.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={ids.some((other, otherIdx) => otherIdx !== index && other === item.id)}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={ids.length >= 3 || ids.length >= eligiblePool.length}
            onClick={addParticipant}
            className="rounded-lg border border-[#30363D] light:border-[#D0D7DE] px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            + Add Participant (max 3)
          </button>
          <button
            type="button"
            disabled={ids.length <= 1}
            onClick={removeParticipant}
            className="rounded-lg border border-[#30363D] light:border-[#D0D7DE] px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            - Remove Participant
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" data-testid="lab-error" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </p>
      )}

      {session && engineState && (
        <>
          <PlaybackControls
            isPlaying={engineState.isPlaying}
            isCompleted={engineState.isCompleted}
            currentStep={engineState.stepIndex}
            totalSteps={engineState.totalSteps}
            speed={engineState.speed}
            onTogglePlay={() => (engineState.isPlaying ? session.engine.pause() : session.engine.play())}
            onRestart={() => session.engine.restart()}
            onPrevStep={() => session.engine.prevStep()}
            onNextStep={() => session.engine.nextStep()}
            onGoToStep={(step) => session.engine.goToStep(step)}
            onSpeedChange={(spd) => session.engine.setSpeed(spd)}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            {session.traces.map(({ adapter, frames, traceGenerationMs }) => {
              const clampedIdx = Math.min(currentStep, frames.length - 1);
              const activeFrame = frames[clampedIdx];
              const finalFrame = frames[frames.length - 1];
              const custom = activeFrame?.stats?.custom || {};
              return (
                <section key={adapter.id} className={`${surface} p-4 space-y-3`} data-testid={`lab-panel-${adapter.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold">{adapter.name}</h2>
                      <p className={`text-xs ${muted}`}>
                        Frame {clampedIdx + 1} / {frames.length}
                        {currentStep >= frames.length ? ' (Holding final frame)' : ''}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-indigo-400 light:text-indigo-700">
                      Trace gen: {traceGenerationMs.toFixed(2)} ms
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                      Comparisons: {activeFrame.stats.comparisons}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                      Writes: {activeFrame.stats.writes}
                    </span>
                    {typeof custom.shift === 'number' && (
                      <span className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] light:border-[#D0D7DE]">
                        Shifts: {custom.shift}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30">
                      Result: {JSON.stringify(finalFrame.metadata?.panel?.result)}
                    </span>
                  </div>

                  <StringVisualizer frame={activeFrame} />
                </section>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}

export default StringLaboratoryPage;
