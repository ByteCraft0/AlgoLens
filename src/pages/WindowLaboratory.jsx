import { useEffect, useState } from 'react';
import { slidingWindows } from '../algorithms/slidingWindow/catalogue.js';
import { loadWindowAdapter } from '../algorithms/slidingWindow/adapter.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { validateFrames } from '../engine/frameValidator.js';

const surface = 'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
const muted = 'text-[#8B949E] light:text-[#656D76]';
const inputClass = 'w-full rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] p-2.5 text-sm outline-none focus:border-indigo-500';
const buttonClass = 'rounded-lg border border-[#30363D] light:border-[#D0D7DE] px-3 py-2 text-xs font-medium hover:border-indigo-500 transition-colors';

export function WindowLaboratory({ Trace }) {
  const [ids, setIds] = useState([
    'sliding-window-maximum',
    'sliding-window-minimum'
  ]);
  const [mode, setMode] = useState('explore');
  const [session, setSession] = useState(null);
  const [state, setState] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setSession(null);
    setState(null);
    setError('');

    if (mode !== 'explore') return;

    const engine = new VisualizationEngine();
    let active = true;

    engine.subscribe(nextState => {
      if (active) setState(nextState);
    });

    Promise.all(ids.map(loadWindowAdapter)).then(adapters => {
      if (!active) return;

      const traces = adapters.map(adapter => {
        if (!adapter) throw new Error('Unknown algorithm.');

        const start = performance.now();
        const frames = validateFrames(
          adapter.generateFrames(adapter.defaultInput)
        );

        return {
          adapter,
          frames,
          elapsed: performance.now() - start
        };
      });

      const longest = traces.reduce((a, b) =>
        a.frames.length >= b.frames.length ? a : b
      );

      const result = engine.loadAdapter(longest.adapter);

      if (!result.success) throw new Error(result.error);

      setSession({ engine, traces });
    }).catch(reason => {
      if (active) setError(reason.message);
    });

    return () => {
      active = false;
      engine.destroy();
    };
  }, [ids, mode]);

  function clearSession() {
    session?.engine.pause();
    setSession(null);
    setState(null);
    setError('');
  }

  function changeMode(value) {
    clearSession();
    setMode(value);
  }

  function changeAlgorithm(index, value) {
    clearSession();
    setIds(previous =>
      previous.map((id, i) => i === index ? value : id)
    );
  }

  function addAlgorithm() {
    const next = slidingWindows.find(entry => !ids.includes(entry.id));
    if (!next || ids.length >= 3) return;
    clearSession();
    setIds(previous => [...previous, next.id]);
  }

  function removeAlgorithm() {
    if (ids.length <= 1) return;
    clearSession();
    setIds(previous => previous.slice(0, -1));
  }

  return (
    <section className="space-y-5">
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-400 light:text-indigo-700">
          Interactive learning laboratory
        </p>
        <h1 className="text-2xl font-bold">
          Sliding Window Technique Laboratory
        </h1>
        <p className={`text-sm ${muted}`}>
          Explore window invariants, candidate structures and execution behavior.
        </p>
      </header>

      <section className={`${surface} space-y-4 p-4`}>
        <label className="block space-y-2">
          <span className={`text-xs ${muted}`}>Mode</span>
          <select aria-label="Laboratory mode"
            className={inputClass}
            value={mode}
            onChange={e => changeMode(e.target.value)}>
            <option value="explore">Exploration</option>
            <option value="cohort">Comparable cohorts</option>
          </select>
        </label>

        {mode === 'explore' && (
          <>
            <p className={`text-sm ${muted}`}>
              Step through up to three algorithms together.
              Each uses its own example input and holds its final frame
              when it finishes.
            </p>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ids.map((id, index) => (
                <label key={index} className="min-w-0 space-y-2">
                  <span className={`text-xs ${muted}`}>
                    Algorithm {index + 1}
                  </span>
                  <select
                    aria-label={'Algorithm ' + (index + 1)}
                    className={inputClass}
                    value={id}
                    onChange={e => changeAlgorithm(index, e.target.value)}>
                    {slidingWindows.map(entry => (
                      <option key={entry.id} value={entry.id}
                        disabled={entry.id !== id && ids.includes(entry.id)}>
                        {entry.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {ids.length < 3 && (
                <button type="button" className={buttonClass}
                  onClick={addAlgorithm}>Add algorithm</button>
              )}
              {ids.length > 1 && (
                <button type="button" className={buttonClass}
                  onClick={removeAlgorithm}>Remove last</button>
              )}
            </div>
          </>
        )}
      </section>

      {mode === 'cohort' ? (
        <section className={`${surface} space-y-3 p-5`}>
          <h2 className="font-semibold">Comparable cohorts</h2>
          <p className={`text-sm leading-relaxed ${muted}`}>
            Each algorithm in this curriculum computes a different result.
            No cohort currently has identical input and output semantics
            for a direct performance ranking.
          </p>
          <button type="button" className={buttonClass}
            onClick={() => changeMode('explore')}>
            Return to exploration
          </button>
        </section>
      ) : (
        <>
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400 light:text-red-700">
              {error}
            </p>
          )}

          {!session && !error && (
            <p role="status" className={`${surface} p-6 text-center text-sm ${muted}`}>
              Preparing algorithm visualizations...
            </p>
          )}

          {session && state && (
            <>
              <PlaybackControls
                isPlaying={state.isPlaying}
                isCompleted={state.isCompleted}
                currentStep={state.stepIndex}
                totalSteps={state.totalSteps}
                speed={state.speed}
                onTogglePlay={() => state.isPlaying
                  ? session.engine.pause() : session.engine.play()}
                onRestart={() => session.engine.restart()}
                onPrevStep={() => session.engine.prevStep()}
                onNextStep={() => session.engine.nextStep()}
                onGoToStep={step => session.engine.goToStep(step)}
                onSpeedChange={speed => session.engine.setSpeed(speed)}
              />

              <p className={`text-xs ${muted}`}>
                Timing measures visualization generation and validation,
                not native algorithm execution speed.
              </p>

              <div className={`grid gap-4 ${
                session.traces.length > 1 ? 'lg:grid-cols-2' : ''
              }`}>
                {session.traces.map(trace => (
                  <article key={trace.adapter.id}
                    className={`${surface} min-w-0 space-y-3 p-4`}>
                    <h2 className="font-semibold">{trace.adapter.name}</h2>
                    <p className="text-xs text-cyan-400 light:text-cyan-700">
                      {trace.adapter.technique}
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] p-3">
                        <p className={`text-[10px] ${muted}`}>Generation and validation</p>
                        <p className="font-mono text-sm">
                          {trace.elapsed.toFixed(2)} ms
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] p-3">
                        <p className={`text-[10px] ${muted}`}>Frames</p>
                        <p className="font-mono text-sm">{trace.frames.length}</p>
                      </div>
                    </div>

                    <Trace frame={trace.frames[
                      Math.min(state.stepIndex, trace.frames.length - 1)
                    ]} />
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}