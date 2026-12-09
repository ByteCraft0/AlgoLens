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
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { WorkspaceSkeleton } from '../components/ui/MotionPrimitives.jsx';
import { recordStoredActivity } from '../services/storageService.js';

const root = '/workspace/sliding-window';
const inputClass =
  'w-full rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-3 py-2 text-xs font-mono text-[#E6EDF3] light:text-slate-900 outline-none focus:border-cyan-500 transition-colors';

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
    const shortcut = (event) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest('input, textarea, select, button, [contenteditable=true]')
      ) {
        return;
      }
      const handlers = {
        ArrowRight: () => engine.nextStep(),
        ArrowLeft: () => engine.prevStep(),
        ' ': () => (engine.isPlaying ? engine.pause() : engine.play()),
        r: () => engine.restart(),
      };
      if (handlers[event.key]) {
        event.preventDefault();
        handlers[event.key]();
      }
    };
    window.addEventListener('keydown', shortcut);
    loadWindowAdapter(id)
      .then((adapter) => {
        if (!active) return;
        if (!adapter) throw new Error('Unknown sliding-window algorithm.');
        const loaded = engine.loadAdapter(adapter);
        if (!loaded.success) throw new Error(loaded.error);
        recordStoredActivity({
          id: adapter.id,
          title: adapter.name,
          category: 'Sliding Window',
        });
        setSession({ adapter, engine });
        setText(
          typeof adapter.defaultInput[0] === 'string'
            ? adapter.defaultInput[0]
            : adapter.defaultInput[0].join(', ')
        );
        setParameter(String(adapter.defaultInput[1] ?? ''));
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      });
    return () => {
      active = false;
      window.removeEventListener('keydown', shortcut);
      engine.destroy();
    };
  }, [id]);

  if (!session) {
    return error ? (
      <div className="p-8 text-sm font-mono text-rose-400" role="alert">
        {error}
      </div>
    ) : (
      <WorkspaceSkeleton />
    );
  }

  const { engine, adapter } = session;
  const frame = state.currentFrame;
  const lesson = lessons[id];

  function run(event) {
    event.preventDefault();
    try {
      const args = [
        typeof adapter.defaultInput[0] === 'string'
          ? text
          : JSON.parse(text.trim().startsWith('[') ? text : '[' + text + ']'),
      ];
      if (adapter.defaultInput.length > 1) {
        if (typeof adapter.defaultInput[1] === 'string') args.push(parameter);
        else {
          if (!parameter.trim()) throw new Error('Enter an integer parameter.');
          args.push(Number(parameter));
        }
      }
      const loaded = engine.setInput(args);
      setError(loaded.success ? '' : loaded.error);
    } catch (reason) {
      setError(reason.message);
    }
  }

  const sourceElement = (
    <SourceCodePanel
      algorithmId={id}
      codeMap={adapter.code}
      activeLine={frame?.metadata?.codeLines}
    />
  );

  const controlsPanel = (
    <div className="space-y-4">
      <form onSubmit={run} className="space-y-3">
        <label className="grid gap-1 text-xs">
          <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
            {typeof adapter.defaultInput[0] === 'string' ? 'Source string' : 'Array values'}
          </span>
          <input className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
        </label>

        {adapter.defaultInput.length > 1 && (
          <label className="grid gap-1 text-xs">
            <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
              {typeof adapter.defaultInput[1] === 'string'
                ? 'Pattern'
                : id === 'minimum-size-subarray-sum'
                  ? 'Target sum'
                  : 'K'}
            </span>
            <input
              className={inputClass}
              value={parameter}
              onChange={(event) => setParameter(event.target.value)}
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
            onChange={(event) => {
              const args = adapter.presets[Number(event.target.value)].args;
              setText(typeof args[0] === 'string' ? args[0] : args[0].join(', '));
              setParameter(String(args[1] ?? ''));
              event.target.value = '';
            }}
          >
            <option value="" disabled>Presets</option>
            {adapter.presets.map((preset, index) => (
              <option key={preset.label} value={index}>{preset.label}</option>
            ))}
          </select>
        </div>
      </form>

      <ExecutionBackendControl
        algorithmId={id}
        input={{
          array: state?.input?.[0] ?? adapter.defaultInput[0],
          k: state?.input?.[1] ?? adapter.defaultInput[1],
        }}
      />
    </div>
  );

  const learnElement = (
    <section className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-5 space-y-3 text-sm leading-relaxed text-[#E6EDF3] light:text-slate-800">
      <p>{lesson.problem}</p>
      <p><strong>Window invariant:</strong> {lesson.invariant}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono bg-[#0D1117] light:bg-slate-50 p-3 rounded-lg border border-[#2B313A] light:border-slate-200">
        <div>Domain: {lesson.domain}</div>
        <div>Returns: {lesson.result}</div>
        <div>Auxiliary space: {lesson.auxiliary}</div>
        <div>Output space: {lesson.outputSpace}</div>
      </div>
      <p className="text-xs text-[#8B949E] light:text-slate-600">
        {id === 'count-distinct-in-window'
          ? 'Expected linear time with a hash map. Hash collisions can increase lookup time.'
          : 'Linear scanning time for a fixed alphabet, including pattern preprocessing where applicable. Each boundary advances in one direction, reusing the previous window.'}
      </p>
      <p><strong>Common Mistake:</strong> {lesson.mistake}</p>
      <p><strong>Application:</strong> {lesson.application}</p>
      <div className="pt-2 border-t border-[#2B313A] light:border-slate-200 flex flex-wrap gap-3 text-xs">
        <span className="text-[#8B949E]">Related workspaces:</span>
        {slidingWindows
          .filter((other) => other.id !== id && typeof other.defaultInput[0] === typeof adapter.defaultInput[0])
          .slice(0, 3)
          .map((other) => (
            <Link key={other.id} className="text-cyan-400 light:text-cyan-700 hover:underline" to={root + '/' + other.id}>
              {other.name}
            </Link>
          ))}
      </div>
    </section>
  );

  return (
    <WorkspaceShell
      categoryKey="slidingWindow"
      categoryLabel="Sliding Window"
      explorerPath={`${root}/explorer`}
      labPath={`${root}/compare`}
      title={adapter.name}
      description={`${adapter.technique} · Bounds include the left index and exclude the right index.`}
      badges={[adapter.technique]}
      spaceComplexity={lesson.auxiliary}
      notice={
        error && (
          <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 light:text-rose-700">
            {error}
          </p>
        )
      }
      narration={frame?.explanation || 'Ready'}
      canvasContent={<WindowTrace frame={frame} />}
      playbackControls={
        <PlaybackControls
          isPlaying={state.isPlaying}
          isCompleted={state.isCompleted}
          status={state.status}
          currentStep={state.stepIndex}
          totalSteps={state.totalSteps}
          speed={state.speed}
          onTogglePlay={() => (state.isPlaying ? engine.pause() : engine.play())}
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

export default function SlidingWindowPage() {
  const { algorithmId = 'explorer' } = useParams();
  const [query, setQuery] = useState('');
  const [technique, setTechnique] = useState('');
  const [domain, setDomain] = useState('');

  if (algorithmId !== 'explorer' && algorithmId !== 'compare') {
    return <Workspace id={algorithmId} />;
  }

  const filtered = slidingWindows.filter(
    (entry) =>
      (!domain || typeof entry.defaultInput[0] === domain) &&
      (!technique || entry.technique === technique) &&
      [entry.name, entry.technique, lessons[entry.id].problem]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );

  const surface = 'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
  const muted = 'text-[#8B949E] light:text-[#656D76]';
  const explorerInputClass =
    'rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 transition-colors';

  function resetFilters() {
    setQuery('');
    setTechnique('');
    setDomain('');
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to={root + '/explorer'}>
          Sliding Window Explorer
        </Link>
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to={root + '/compare'}>
          Technique Laboratory
        </Link>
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
              ['Source files', slidingWindows.length * 5],
            ].map(([label, value]) => (
              <div key={label} className={`${surface} p-3 sm:p-5`}>
                <p className={`text-xs ${muted}`}>{label}</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-indigo-400 light:text-indigo-700">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <section className={`${surface} space-y-3 p-4`}>
            <div className="flex flex-wrap gap-2">
              <input
                aria-label="Search algorithms"
                className={`${explorerInputClass} min-w-0 flex-1`}
                placeholder="Search algorithms"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />

              <select
                aria-label="Input category"
                className={explorerInputClass}
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              >
                <option value="">All inputs</option>
                <option value="object">Numeric arrays</option>
                <option value="string">Strings</option>
              </select>

              <select
                aria-label="Technique"
                className={explorerInputClass}
                value={technique}
                onChange={(e) => setTechnique(e.target.value)}
              >
                <option value="">All techniques</option>
                {[...new Set(slidingWindows.map((s) => s.technique))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between">
              <p className={`text-xs ${muted}`} aria-live="polite">
                Showing {filtered.length} of {slidingWindows.length} algorithms
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-indigo-400 light:text-indigo-700 hover:underline"
              >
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
              {filtered.map((entry) => {
                const lesson = lessons[entry.id];

                return (
                  <Link
                    key={entry.id}
                    to={root + '/' + entry.id}
                    className={`${surface} group flex min-w-0 flex-col gap-3 p-5 transition-colors hover:border-indigo-500 focus-visible:outline focus-visible:outline-indigo-500`}
                  >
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

                    <p className="text-xs font-medium text-indigo-400 light:text-indigo-700">
                      <span>Open workspace</span> <span aria-hidden="true">→</span>
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <WindowLaboratory Trace={WindowTrace} />
      )}
    </main>
  );
}
