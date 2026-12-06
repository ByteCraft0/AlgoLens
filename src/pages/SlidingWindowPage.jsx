import { SlidingWindowVisualizer as WindowTrace } from '../components/visualizers/SlidingWindowVisualizer.jsx';
import { useEffect, useState } from 'react';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { Link, useParams } from 'react-router-dom';
import { WindowLaboratory } from './WindowLaboratory.jsx';
import { lessons } from '../algorithms/slidingWindow/lessons.js';
import { slidingWindows } from '../algorithms/slidingWindow/catalogue.js';
import { loadWindowAdapter } from '../algorithms/slidingWindow/adapter.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { ExecutionBackendControl } from '../components/workspace/ExecutionBackendControl.jsx';

const root = '/workspace/sliding-window';
const inputClass = 'rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 transition-colors';

function Workspace({ id }) {
  const [session, setSession] = useState(null);
  const [state, setState] = useState(null);
  const [text, setText] = useState('');
  const [parameter, setParameter] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const engine = new VisualizationEngine();
    let active = true;
    engine.subscribe(setState);
    const shortcut = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, textarea, select, button, [contenteditable=true]')) return;
      const handlers = { ArrowRight: () => engine.nextStep(), ArrowLeft: () => engine.prevStep(),
        ' ': () => engine.isPlaying ? engine.pause() : engine.play(), r: () => engine.restart() };
      if (handlers[event.key]) { event.preventDefault(); handlers[event.key](); }
    };
    window.addEventListener('keydown', shortcut);
    loadWindowAdapter(id).then(adapter => {
      if (!active) return;
      if (!adapter) throw new Error('Unknown sliding-window algorithm.');
      const loaded = engine.loadAdapter(adapter);
      if (!loaded.success) throw new Error(loaded.error);
      setSession({ adapter, engine });
      setText(typeof adapter.defaultInput[0] === 'string' ? adapter.defaultInput[0] : adapter.defaultInput[0].join(', '));
      setParameter(String(adapter.defaultInput[1] ?? ''));
    }).catch(reason => { if (active) setError(reason.message); });
    return () => { active = false; window.removeEventListener('keydown', shortcut); engine.destroy(); };
  }, [id]);
  if (!session) return <p role="status">{error || 'Loading algorithm…'}</p>;
  const { engine, adapter } = session;
  const frame = state.currentFrame;
  function run(event) {
    event.preventDefault();
    try {
      const args = [typeof adapter.defaultInput[0] === 'string' ? text : JSON.parse(text.trim().startsWith('[') ? text : '[' + text + ']')];
      if (adapter.defaultInput.length > 1) {
        if (typeof adapter.defaultInput[1] === 'string') args.push(parameter);
        else {
          if (!parameter.trim()) throw new Error('Enter an integer parameter.');
          args.push(Number(parameter));
        }
      }
      const loaded = engine.setInput(args);
      setError(loaded.success ? '' : loaded.error);
    } catch (reason) { setError(reason.message); }
  }
  return <div className="space-y-5">
    <h1 className="text-2xl font-semibold">{adapter.name}</h1>
    <p>{adapter.technique} · Bounds include the left index and exclude the right index.</p>
    <section className="space-y-2"><p>{lessons[id].problem}</p>
      <p><strong>Window invariant</strong> · {lessons[id].invariant}</p>
      <details><summary>Inputs, results and complexity</summary>
        <p>{lessons[id].domain}. Returns {lessons[id].result.toLowerCase()}.</p>
        <p>Auxiliary space {lessons[id].auxiliary}. Output space {lessons[id].outputSpace}. A is the printable ASCII alphabet size.</p>
        <p>{id === 'count-distinct-in-window' ? 'Expected linear time with a hash map. Hash collisions can increase lookup time.' :
          'Linear scanning time for a fixed alphabet, including pattern preprocessing where applicable.'} Each boundary advances in one direction, reusing the previous window.</p>
        <p>Related workspaces</p><ul>{slidingWindows.filter(other => other.id !== id && typeof other.defaultInput[0] === typeof adapter.defaultInput[0]).slice(0, 3).map(other =>
          <li key={other.id}><Link className="underline" to={root + '/' + other.id}>{other.name}</Link></li>)}</ul>
      </details>
      <details><summary>Common mistake and application</summary><p>{lessons[id].mistake}</p><p>{lessons[id].application}</p></details>
    </section>
    <form onSubmit={run} className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">{typeof adapter.defaultInput[0] === 'string' ? 'Source string' : 'Array values'}<input className={inputClass} value={text} onChange={e => setText(e.target.value)} /></label>
       {adapter.defaultInput.length > 1 && <label className="grid gap-1">{typeof adapter.defaultInput[1] === 'string' ? 'Pattern' : id === 'minimum-size-subarray-sum' ? 'Target sum' : 'K'}
        <input className={inputClass} value={parameter} onChange={event => setParameter(event.target.value)} /></label>}
      <button type="submit" className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors">Run</button>
      <select aria-label="Input preset" className={inputClass} defaultValue="" onChange={event => {
        const args = adapter.presets[Number(event.target.value)].args;
        setText(typeof args[0] === 'string' ? args[0] : args[0].join(', '));
        setParameter(String(args[1] ?? ''));
        event.target.value = '';
      }}><option value="" disabled>Choose preset</option>{adapter.presets.map((preset, index) => <option key={preset.label} value={index}>{preset.label}</option>)}</select>
    </form>
    {error && <p role="alert">{error}</p>}
    <ExecutionBackendControl
      algorithmId={id}
      input={{
        array: state?.input?.[0] ?? adapter.defaultInput[0],
        k: state?.input?.[1] ?? adapter.defaultInput[1],
      }}
    />
    <PlaybackControls isPlaying={state.isPlaying} isCompleted={state.isCompleted} currentStep={state.stepIndex}
      totalSteps={state.totalSteps} speed={state.speed} onTogglePlay={() => state.isPlaying ? engine.pause() : engine.play()}
      onRestart={() => engine.restart()} onPrevStep={() => engine.prevStep()} onNextStep={() => engine.nextStep()}
      onGoToStep={step => engine.goToStep(step)} onSpeedChange={speed => engine.setSpeed(speed)} />
    <WindowTrace frame={frame} />
    <SourceCodePanel algorithmId={id} codeMap={adapter.code} activeLine={frame?.metadata?.codeLines} />
  </div>;
}

export default function SlidingWindowPage() {
  const { algorithmId = 'explorer' } = useParams();
  const [query, setQuery] = useState('');
  const [technique, setTechnique] = useState('');
  const [domain, setDomain] = useState('');

  const filtered = slidingWindows.filter(entry =>
    (!domain || typeof entry.defaultInput[0] === domain) &&
    (!technique || entry.technique === technique) &&
    [entry.name, entry.technique, lessons[entry.id].problem]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  const surface = 'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
  const muted = 'text-[#8B949E] light:text-[#656D76]';

  function resetFilters() {
    setQuery('');
    setTechnique('');
    setDomain('');
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline"
          to={root + '/explorer'}>Sliding Window Explorer</Link>
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline"
          to={root + '/compare'}>Technique Laboratory</Link>
      </nav>

      {algorithmId === 'explorer' ? (
        <>
          <header className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-widest text-indigo-400 light:text-indigo-700">
              Phase 02.3 / Sequences and Searching
            </p>
            <h1 className="text-3xl font-bold">Sliding Window Explorer</h1>
            <p className={`text-sm ${muted}`}>
              Master efficient subarray and substring algorithms through interactive visualization.
            </p>
          </header>

          <div className="grid grid-cols-3 gap-3">
            {[
              ['Algorithms', slidingWindows.length],
              ['Languages', 5],
              ['Source files', slidingWindows.length * 5]
            ].map(([label, value]) => (
              <div key={label} className={`${surface} p-3 sm:p-5`}>
                <p className={`text-xs ${muted}`}>{label}</p>
                <p className="mt-1 text-2xl font-bold font-mono text-indigo-400 light:text-indigo-700">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <section className={`${surface} space-y-3 p-4`}>
            <div className="flex flex-wrap gap-2">
              <input
                aria-label="Search algorithms"
                className={`${inputClass} min-w-0 flex-1`}
                placeholder="Search algorithms"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />

              <select aria-label="Input category" className={inputClass}
                value={domain} onChange={e => setDomain(e.target.value)}>
                <option value="">All inputs</option>
                <option value="object">Numeric arrays</option>
                <option value="string">Strings</option>
              </select>

              <select aria-label="Technique" className={inputClass}
                value={technique} onChange={e => setTechnique(e.target.value)}>
                <option value="">All techniques</option>
                {[...new Set(slidingWindows.map(s => s.technique))].map(t =>
                  <option key={t}>{t}</option>
                )}
              </select>
            </div>

            <div className="flex items-center justify-between">
              <p className={`text-xs ${muted}`} aria-live="polite">
                Showing {filtered.length} of {slidingWindows.length} algorithms
              </p>
              <button type="button" onClick={resetFilters}
                className="text-xs text-indigo-400 light:text-indigo-700 hover:underline">
                Reset filters
              </button>
            </div>
          </section>

          {filtered.length === 0 ? (
            <div className={`${surface} p-10 text-center`}>
              <h2 className="font-semibold">No matching algorithms</h2>
              <p className={`mt-2 text-sm ${muted}`}>
                Try another search or reset your filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map(entry => {
                const lesson = lessons[entry.id];

                return (
                  <Link key={entry.id} to={root + '/' + entry.id}
                    className={`${surface} group flex min-w-0 flex-col gap-3 p-5 transition-colors hover:border-indigo-500 focus-visible:outline focus-visible:outline-indigo-500`}>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-indigo-500/10 px-2 py-1 text-xs text-indigo-400 light:text-indigo-700">
                        {typeof entry.defaultInput[0] === 'string' ? 'String' : 'Array'}
                      </span>
                      <span className="text-xs text-emerald-400 light:text-emerald-700">
                        Available
                      </span>
                    </div>

                    <h2 className="text-base font-semibold group-hover:text-indigo-400 light:group-hover:text-indigo-700">
                      {entry.name}
                    </h2>

                    <span className="w-fit rounded-md border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-xs text-cyan-400 light:text-cyan-700">
                      {entry.technique}
                    </span>

                    <p className={`flex-1 text-sm leading-relaxed ${muted}`}>
                      {lesson.problem}
                    </p>

                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] p-3">
                      <div className="min-w-0">
                        <p className={`text-[10px] ${muted}`}>Auxiliary space</p>
                        <p className="break-words font-mono text-xs">{lesson.auxiliary}</p>
                      </div>
                      <div className="min-w-0">
                        <p className={`text-[10px] ${muted}`}>Output space</p>
                        <p className="break-words font-mono text-xs">{lesson.outputSpace}</p>
                      </div>
                    </div>

                    <p className={`text-xs ${muted}`}>{lesson.domain}</p>

                    <div className="flex justify-between border-t border-[#30363D] light:border-[#D0D7DE] pt-3 text-xs font-medium text-indigo-400 light:text-indigo-700">
                      <span>Open workspace</span>
                      <span aria-hidden="true">&rarr;</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      ) : algorithmId === 'compare' ? (
        <WindowLaboratory Trace={WindowTrace} />
      ) : (
        <Workspace key={algorithmId} id={algorithmId} />
      )}
    </main>
  );
}