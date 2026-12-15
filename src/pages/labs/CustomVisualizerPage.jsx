import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { createExecutionController } from '../../execution/executionController.js';
import { EXECUTION_MODES } from '../../execution/executionContract.js';
import { buildVisualizationFromTrace } from '../../intelligence/sourceVisualizer.js';

const DEFAULT_CUSTOM_SOURCE = `const arr = [6, 2, 8, 1, 5];
for (let i = 0; i < arr.length - 1; i++) {
  for (let j = 0; j < arr.length - 1 - i; j++) {
    if (arr[j] > arr[j + 1]) {
      const tmp = arr[j];
      arr[j] = arr[j + 1];
      arr[j + 1] = tmp;
    }
  }
}
console.log("Sorted:", arr);`;

export default function CustomVisualizerPage() {
  const [source, setSource] = useState(DEFAULT_CUSTOM_SOURCE);
  const [trace, setTrace] = useState(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);
  const ctrlRef = useRef(null);
  const ownerRef = useRef(null);
  const sourceRef = useRef(source);
  const mountedRef = useRef(false);
  const playbackOwnerRef = useRef(null);
  const terminationBlockedRef = useRef(false);

  const [
    terminationBlocked,
    setTerminationBlocked,
  ] = useState(false);

  function stopPlayback() {
    const playback = playbackOwnerRef.current;

    playbackOwnerRef.current = null;

    if (playback?.timer !== undefined) {
      clearTimeout(playback.timer);
    }

    setPlaying(false);
  }

  function invalidateExecution() {
    const owner = ownerRef.current;

    ownerRef.current = null;

    if (!owner) {
      return !terminationBlockedRef.current;
    }

    let confirmed = false;

    try {
      confirmed =
        owner.controller.cancel()?.confirmed === true;
    } catch {
      confirmed = false;
    }

    if (!confirmed) {
      terminationBlockedRef.current = true;
      setTerminationBlocked(true);
    }

    return (
      confirmed &&
      !terminationBlockedRef.current
    );
  }

  useEffect(() => {
    const ctrl = createExecutionController();

    ctrlRef.current = ctrl;
    mountedRef.current = true;

    function handleScopeChange(event) {
      if (event?.detail?.area !== 'scope') return;

      ownerRef.current = null;

      const playback = playbackOwnerRef.current;
      playbackOwnerRef.current = null;

      if (playback?.timer !== undefined) {
        clearTimeout(playback.timer);
      }

      let confirmed = false;

      try {
        confirmed =
          ctrl.cancel()?.confirmed === true;

        ctrl.resetOnAccountChange();
      } catch {
        confirmed = false;
      }

      if (!confirmed) {
        terminationBlockedRef.current = true;
        setTerminationBlocked(true);
      }

      const blocked =
        terminationBlockedRef.current;

      sourceRef.current = DEFAULT_CUSTOM_SOURCE;

      setSource(DEFAULT_CUSTOM_SOURCE);
      setTrace(null);
      setStepIdx(0);
      setPlaying(false);
      setRunning(false);

      setError(
        blocked
          ? 'Previous execution termination could not be confirmed. Reopen the laboratory before running again.'
          : null
      );
    }

    window.addEventListener(
      'algolens:storage-updated',
      handleScopeChange
    );

    return () => {
      mountedRef.current = false;
      ownerRef.current = null;

      const playback = playbackOwnerRef.current;
      playbackOwnerRef.current = null;

      if (playback?.timer !== undefined) {
        clearTimeout(playback.timer);
      }

      window.removeEventListener(
        'algolens:storage-updated',
        handleScopeChange
      );

      if (ctrlRef.current === ctrl) {
        ctrlRef.current = null;
      }

      ctrl.dispose();
    };
  }, []);

  const viz = useMemo(
    () => buildVisualizationFromTrace(
      trace,
      'js-subset'
    ),
    [trace]
  );

  const frames = viz.frames;

  const currentFrame =
    frames[stepIdx] || null;

  useLayoutEffect(() => {
    if (
      !playing ||
      running ||
      frames.length === 0 ||
      stepIdx >= frames.length - 1
    ) return undefined;

    const playback = {};

    playbackOwnerRef.current = playback;

    playback.timer = setTimeout(() => {
      if (
        playbackOwnerRef.current !== playback ||
        !mountedRef.current
      ) return;

      playbackOwnerRef.current = null;

      const next = Math.min(
        frames.length - 1,
        stepIdx + 1
      );

      setStepIdx(next);

      if (next >= frames.length - 1) {
        setPlaying(false);
      }
    }, 350);

    return () => {
      if (playbackOwnerRef.current === playback) {
        playbackOwnerRef.current = null;
      }

      clearTimeout(playback.timer);
    };
  }, [playing, running, frames, stepIdx]);

  const handleSourceChange = nextSource => {
    if (nextSource === sourceRef.current) return;

    sourceRef.current = nextSource;

    stopPlayback();

    const safeToContinue =
      invalidateExecution();

    setSource(nextSource);
    setTrace(null);
    setStepIdx(0);
    setRunning(false);

    setError(
      safeToContinue
        ? null
        : 'Previous execution termination could not be confirmed. Reopen the laboratory before running again.'
    );
  };

  const handleCancelTrace = () => {
    if (!ownerRef.current) return;

    stopPlayback();

    const confirmed = invalidateExecution();

    setRunning(false);
    setTrace(null);
    setStepIdx(0);

    setError(
      confirmed
        ? 'Visualization execution cancelled.'
        : 'Execution termination could not be confirmed. Reopen the laboratory before running again.'
    );
  };

  const handleRunTrace = async () => {
    const controller = ctrlRef.current;

    if (
      !controller ||
      !mountedRef.current ||
      ownerRef.current ||
      terminationBlockedRef.current
    ) return;

    const owner = {
      controller,
      source: sourceRef.current,
    };

    ownerRef.current = owner;

    const ownsExecution = () =>
      mountedRef.current &&
      ownerRef.current === owner &&
      ctrlRef.current === controller &&
      sourceRef.current === owner.source;

    stopPlayback();

    setRunning(true);
    setTrace(null);
    setStepIdx(0);
    setError(null);

    try {
      const result = await controller.run({
        languageId: 'js-subset',
        entryFile: 'custom.js',
        sourceFiles: [{
          name: 'custom.js',
          content: owner.source,
        }],
        mode: EXECUTION_MODES.TRACE,
      });

      if (!ownsExecution()) return;

      if (
        !result ||
        typeof result !== 'object' ||
        Array.isArray(result)
      ) {
        setError(
          'Execution returned an invalid response.'
        );

        return;
      }

      if (result.cancelled === true) {
        setError(
          'Visualization execution cancelled.'
        );

        return;
      }

      if (!Array.isArray(result.events)) {
        setError(
          typeof result.error === 'string' &&
          result.error
            ? result.error
            : 'Execution did not return a valid trace.'
        );

        return;
      }

      setTrace(result);
      setStepIdx(0);

      if (result.ok !== true) {
        setError(
          typeof result.error === 'string' &&
          result.error
            ? result.error
            : 'Execution did not complete successfully.'
        );
      }
    } catch (error) {
      if (!ownsExecution()) return;

      setError(
        error instanceof Error
          ? error.message
          : 'Visualization trace failed.'
      );
    } finally {
      if (ownsExecution()) {
        ownerRef.current = null;
        setRunning(false);
      }
    }
  };

  const navigateFrame = next => {
    if (running || frames.length === 0) return;

    stopPlayback();

    if (!Number.isSafeInteger(next)) return;

    setStepIdx(
      Math.max(
        0,
        Math.min(frames.length - 1, next)
      )
    );
  };

  const togglePlayback = () => {
    if (running || frames.length < 2) return;

    if (playing) {
      stopPlayback();
      return;
    }

    if (stepIdx >= frames.length - 1) {
      setStepIdx(0);
    }

    setPlaying(true);
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/labs" className="inline-flex items-center gap-1 text-cyan-400 hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Laboratories</span>
          </Link>
          <h1 className="text-xl font-bold text-[#E6EDF3] light:text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            <span>Custom Source-to-Visualization Lab</span>
          </h1>
          <p className="text-[#8B949E]">
            Drives interactive array and variable visualizations directly from Educational JavaScript AST execution traces.
          </p>
        </div>
        <button
          type="button"
          disabled={running || terminationBlocked}
          onClick={handleRunTrace}
          className="px-3.5 py-2 rounded-lg bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-50 font-semibold flex items-center gap-1.5"
        >
          <Play className="w-4 h-4" />
          <span>{running ? 'Tracing...' : 'Trace & Visualize'}</span>
        </button>

        {running && (
          <button
            type="button"
            onClick={handleCancelTrace}
            className="px-3 py-2 rounded-lg border border-rose-500/50 text-rose-400"
          >
            Cancel Visualization
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white overflow-hidden flex flex-col">
          <div className="px-3 py-2 border-b border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 font-semibold">
            Educational JavaScript Source
          </div>
          <textarea
            aria-label="Custom Visualizer Source"
            rows={16}
            value={source}
            onChange={(e) => handleSourceChange(e.target.value)}
            className="w-full p-3 font-mono text-xs bg-[#0D1117] light:bg-white text-[#E6EDF3] light:text-slate-900 outline-none resize-y"
          />
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-4">
          {viz.snapshotLimited && (
            <p role="status" className="text-amber-400">
              Some snapshot values were shortened or omitted to keep visualization bounded.
            </p>
          )}

          {viz.truncated && (
            <p
              role="status"
              className="text-amber-400 light:text-amber-700"
            >
              Partial visualization: displaying {viz.totalFrames}
              {' '}frames from {viz.sourceEventCount} recorded events.
              {viz.budgetTruncated ? 'The snapshot budget was reached.' : 'The visualization frame limit was reached.'}
            </p>
          )}

          {viz.skippedEvents > 0 && (
            <p
              role="status"
              className="text-amber-400 light:text-amber-700"
            >
              {viz.skippedEvents} invalid trace events were omitted.
            </p>
          )}

          {trace && trace.ok !== true && frames.length > 0 && (
            <p
              role="status"
              className="text-amber-400 light:text-amber-700"
            >
              Partial execution trace. The program did not complete successfully.
            </p>
          )}

          {frames.length === 0 ? (
            <div className="py-12 text-center text-[#8B949E]">
              {trace
                ? viz.reason || 'No visualization frames available.'
                : 'Click "Trace & Visualize" to execute your Educational JavaScript program and inspect each frame.'}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#30363D] light:border-slate-200">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Reset Visualization"
                    onClick={() => navigateFrame(0)}
                    className="p-1.5 rounded border border-[#30363D] light:border-slate-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Previous Frame"
                    disabled={stepIdx === 0 || running}
                    onClick={() => navigateFrame(stepIdx - 1)}
                    className="p-1.5 rounded border border-[#30363D] light:border-slate-300"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={playing ? 'Pause' : 'Play'}
                    disabled={frames.length < 2 || running}
                    onClick={togglePlayback}
                    className="px-2.5 py-1.5 rounded bg-cyan-600 text-white"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="Next Frame"
                    disabled={stepIdx >= frames.length - 1 || running}
                    onClick={() => navigateFrame(stepIdx + 1)}
                    className="p-1.5 rounded border border-[#30363D] light:border-slate-300"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="font-mono text-[#8B949E]">
                  Frame {stepIdx + 1} / {frames.length} • Line {currentFrame?.line}
                </span>
              </div>

              <input
                type="range"
                aria-label="Visualization Timeline"
                min={0}
                max={Math.max(0, frames.length - 1)}
                value={stepIdx}
                onChange={(e) => navigateFrame(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />

              {currentFrame?.arrays?.length > 0 && (
                <div className="space-y-3">
                  {currentFrame.arrays.map((arr) => {
                    const maxVal = Math.max(1, ...arr.values.map((v) => (typeof v === 'number' ? Math.abs(v) : 1)));
                    return (
                      <div key={arr.name} className="space-y-1.5">
                        <div className="font-mono font-semibold text-cyan-400">{arr.name}</div>

                        {arr.values.length === 0 && (
                          <p className="text-[#8B949E]">Empty array</p>
                        )}

                        {arr.removedCount > 0 && (
                          <p className="text-amber-400 light:text-amber-700">
                            Array length decreased by {arr.removedCount}.
                          </p>
                        )}
                        <div className="flex items-end gap-1.5 h-32 p-2 rounded bg-[#0D1117] light:bg-slate-50 border border-[#30363D] light:border-slate-200">
                          {arr.values.map((val, idx) => {
                            const changed = arr.changedIndices.includes(idx);
                            const pct = typeof val === 'number' ? Math.max(12, Math.round((Math.abs(val) / maxVal) * 100)) : 50;
                            return (
                              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                                <span className="font-mono text-[10px]">{String(val)}</span>
                                <div
                                  className={`w-full rounded-t transition-all ${
                                    changed ? 'bg-amber-400' : 'bg-cyan-500'
                                  }`}
                                  style={{ height: `${pct}%` }}
                                />
                                <span className="font-mono text-[9px] text-[#8B949E]">{idx}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-2.5 rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50">
                  <div className="font-semibold mb-1 text-[#8B949E]">Variables</div>
                  <pre className="font-mono text-[11px] overflow-x-auto">
                    {JSON.stringify(currentFrame?.variables || {}, null, 2)}
                  </pre>
                </div>
                <div className="p-2.5 rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50">
                  <div className="font-semibold mb-1 text-[#8B949E]">Trace Explanation &amp; Output</div>
                  <p className="mb-2 text-[#E6EDF3] light:text-slate-900">{currentFrame?.explanation}</p>
                  <pre className="font-mono text-[11px] text-emerald-400 light:text-emerald-700 whitespace-pre-wrap">
                    {(currentFrame?.consoleOutput || []).join('\n') || '(no console output yet)'}
                  </pre>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
