/**
 * @file GraphWorkspacePage.jsx
 * Unified Interactive Graph Studio for Phase 05 (All 20 Graph Algorithms)
 * integrated into the P01 Universal Instrument Bench WorkspaceShell.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, AlertTriangle, GitBranch } from 'lucide-react';
import { GRAPH_INDEX } from '../algorithms/graphs/graphIndex.js';
import { getGraphAlgorithmById } from '../algorithms/graphs/catalogue.js';
import { createGraphAdapter } from '../algorithms/graphs/adapter.js';
import {
  GRAPH_ALGORITHM_REQUIREMENTS,
  GraphAlgorithmId,
  checkAlgorithmCompatibility,
} from '../algorithms/graphs/contracts.js';
import {
  GRAPH_PRESETS,
  addEdgeToGraph,
  addVertexToGraph,
  createGraph,
  createPresetGraph,
  formatGraphEdgeList,
  parseGraphText,
  removeEdgeFromGraph,
  removeVertexFromGraph,
} from '../algorithms/graphs/graphModel.js';
import { runGraphAlgorithm } from '../algorithms/graphs/operations.js';
import { useGraphStudio } from '../context/GraphStudioContext.jsx';
import GraphStudioVisualizer from '../components/visualizers/GraphStudioVisualizer.jsx';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { SourceCodePanel } from '../components/workspace/SourceCodePanel.jsx';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell.jsx';
import { LazyMemoryExecutionTab } from '../components/hardware/LazyMemoryExecutionTab.jsx';
import { recordStoredActivity } from '../services/storageService.js';

export default function GraphWorkspacePage({ algorithmId: propAlgId }) {
  const params = useParams();
  const navigate = useNavigate();
  const activeId = propAlgId || params.algorithmId || GraphAlgorithmId.BFS;
  const entry = getGraphAlgorithmById(activeId) || GRAPH_INDEX[0];
  const req = GRAPH_ALGORITHM_REQUIREMENTS[entry.id];

  const studio = useGraphStudio();
  const saved = studio?.getSession('default');

  const [graph, setGraph] = useState(() => saved?.graph || createPresetGraph(entry.defaultPreset));
  const [sourceVertex, setSourceVertex] = useState(() => saved?.sourceVertex || 'A');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const [newVertex, setNewVertex] = useState('');
  const [edgeU, setEdgeU] = useState('A');
  const [edgeV, setEdgeV] = useState('B');
  const [edgeWeight, setEdgeWeight] = useState('1');
  const [selectedVertex, setSelectedVertex] = useState(null);
  const [builderError, setBuilderError] = useState(null);
  const [edgeText, setEdgeText] = useState(() =>
    formatGraphEdgeList(saved?.graph || createPresetGraph(entry.defaultPreset))
  );

  const [sources, setSources] = useState({});
  const [sourceError, setSourceError] = useState(null);

  useEffect(() => {
    recordStoredActivity({
      id: entry.id,
      title: entry.name,
      category: 'Graphs',
    });
  }, [entry.id, entry.name]);

  useEffect(() => {
    studio?.setSession('default', { graph, sourceVertex });
  }, [graph, sourceVertex, studio]);

  useEffect(() => {
    setEdgeText(formatGraphEdgeList(graph));
    setSelectedVertex((previous) => graph.vertices.includes(previous) ? previous : null);
  }, [graph]);

  useEffect(() => {
    if (graph.vertices.length > 0 && !graph.vertices.includes(sourceVertex)) {
      setSourceVertex(graph.vertices[0]);
    }
    if (graph.vertices.length > 0 && !graph.vertices.includes(edgeU)) {
      setEdgeU(graph.vertices[0]);
    }
    if (graph.vertices.length > 0 && !graph.vertices.includes(edgeV)) {
      setEdgeV(graph.vertices[1] ?? graph.vertices[0]);
    }
  }, [graph, sourceVertex, edgeU, edgeV]);

  useEffect(() => {
    let cancelled = false;
    setSources({});
    setSourceError(null);
    Promise.resolve().then(() => {
      if (cancelled) return null;
      const adapter = createGraphAdapter(entry.id);
      if (!adapter) throw new Error('Graph source adapter unavailable.');
      return adapter.loadSources();
    }).then((loaded) => {
      if (!cancelled) setSources(loaded || {});
    }).catch(() => {
      if (!cancelled) setSourceError('Unable to load graph source code.');
    });
    return () => {
      cancelled = true;
    };
  }, [entry.id]);

  const execution = useMemo(() => {
    return runGraphAlgorithm(entry.id, graph, { source: sourceVertex });
  }, [entry.id, graph, sourceVertex]);

  const frames = useMemo(() => execution.frames || [], [execution.frames]);
  const clampedStep = Math.max(0, Math.min(stepIndex, Math.max(0, frames.length - 1)));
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
    setStepIndex(0);
    setIsPlaying(false);
  }, [entry.id, graph, sourceVertex]);

  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return undefined;
    if (clampedStep >= frames.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const intervalMs = Math.max(100, Math.round(550 / speed));
    const timer = setTimeout(() => {
      setStepIndex((i) => Math.max(0, Math.min(frames.length - 1, i + 1)));
    }, intervalMs);
    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, frames, speed]);

  const loadPreset = (id) => {
    setIsPlaying(false);
    setStepIndex(0);
    setSelectedVertex(null);
    setGraph(createPresetGraph(id));
    setBuilderError(null);
  };

  const handleLoadCompatiblePreset = () => loadPreset(entry.defaultPreset);

  const handleAddVertex = () => {
    const res = addVertexToGraph(graph, newVertex);
    if (res.error) {
      setBuilderError(res.error);
    } else {
      setGraph(res.graph);
      setNewVertex('');
      setBuilderError(null);
    }
  };

  const handleAddEdge = () => {
    const weight = graph.weighted ? Number(edgeWeight) : 1;
    if (graph.weighted && (!edgeWeight.trim() || !Number.isFinite(weight))) {
      setBuilderError('Enter a finite edge weight.');
      return;
    }
    const res = addEdgeToGraph(graph, edgeU, edgeV, weight);
    if (res.error) {
      setBuilderError(res.error);
    } else {
      setGraph(res.graph);
      setBuilderError(null);
    }
  };

  const handleApplyEdgeText = () => {
    try {
      const parsed = parseGraphText(graph.vertices.join(' '), edgeText, {
        directed: graph.directed,
        weighted: graph.weighted,
      });
      setSelectedVertex(null);
      setGraph(parsed);
      setBuilderError(null);
    } catch {
      setBuilderError('Unable to parse edge list.');
    }
  };

  const handleNodeMove = (v, pos) => {
    setGraph((prev) =>
      createGraph({
        ...prev,
        positions: { ...prev.positions, [v]: pos },
        layoutMode: 'manual',
      })
    );
  };

  const compatibility = checkAlgorithmCompatibility(entry.id, graph);

  const sourceElement = sourceError ? (
    <div role="alert">{sourceError}</div>
  ) : (
    <SourceCodePanel
      algorithmId={entry.id}
      codeMap={sources}
      activeLine={currentFrame?.codeLine || null}
    />
  );

  const builderPanel = (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold flex items-center gap-1.5 text-[#E6EDF3] light:text-slate-900">
          <GitBranch className="w-4 h-4 text-rose-400 light:text-rose-600" />
          <span>Graph Builder</span>
        </span>
        <select
          aria-label="Layout mode"
          value={graph.layoutMode}
          onChange={(e) =>
            setGraph((prev) =>
              createGraph({ ...prev, positions: {}, layoutMode: e.target.value })
            )
          }
          className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        >
          <option value="circular">Circular</option>
          <option value="force">Force-Directed</option>
          <option value="layered">Layered DAG</option>
          <option value="grid">Grid</option>
        </select>
      </div>

      {/* Presets & Mode Toggles */}
      <div className="space-y-2">
        <label className="block text-[11px] font-mono text-[#8B949E] light:text-slate-600">
          Preset Graph
        </label>
        <select
          aria-label="Load preset graph"
          onChange={(e) => loadPreset(e.target.value)}
          defaultValue={entry.defaultPreset}
          className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        >
          {Object.values(GRAPH_PRESETS).map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[#E6EDF3] light:text-slate-800">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={graph.directed}
              onChange={(e) =>
                setGraph((prev) => createGraph({ ...prev, directed: e.target.checked }))
              }
              className="accent-cyan-400"
            />
            <span>Directed</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={graph.weighted}
              onChange={(e) =>
                setGraph((prev) => createGraph({ ...prev, weighted: e.target.checked }))
              }
              className="accent-cyan-400"
            />
            <span>Weighted</span>
          </label>
          {req?.requiresSource && (
            <label className="flex items-center gap-1.5 text-[#8B949E] light:text-slate-600 ml-auto">
              <span>Source:</span>
              <select
                aria-label="Source vertex"
                value={sourceVertex}
                onChange={(e) => setSourceVertex(e.target.value)}
                className="px-2 py-0.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
              >
                {graph.vertices.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Add / Remove Vertex */}
      <div className="space-y-2 border-t border-[#2B313A] light:border-slate-200 pt-3">
        <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
          Vertices ({graph.vertices.length})
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newVertex}
            onChange={(e) => setNewVertex(e.target.value)}
            placeholder="Label (e.g. H)"
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
          />
          <button
            type="button"
            onClick={handleAddVertex}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1C2128] light:bg-slate-200 hover:bg-[#2B313A] light:hover:bg-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        {selectedVertex && graph.vertices.includes(selectedVertex) && (
          <button
            type="button"
            onClick={() => {
              setGraph((prev) => removeVertexFromGraph(prev, selectedVertex));
              setSelectedVertex(null);
            }}
            className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-400 light:text-red-700 hover:bg-red-500/10 text-xs font-mono"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove Selected ({selectedVertex})
          </button>
        )}
      </div>

      {/* Add Edge */}
      <div className="space-y-2 border-t border-[#2B313A] light:border-slate-200 pt-3">
        <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
          Add / Update Edge ({graph.edges.length})
        </div>
        <div className="grid grid-cols-3 gap-2">
          <select
            aria-label="Edge start vertex"
            value={edgeU}
            onChange={(e) => setEdgeU(e.target.value)}
            className="px-2 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
          >
            {graph.vertices.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Edge end vertex"
            value={edgeV}
            onChange={(e) => setEdgeV(e.target.value)}
            className="px-2 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
          >
            {graph.vertices.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <input
            type="number"
            aria-label="Edge weight"
            value={edgeWeight}
            onChange={(e) => setEdgeWeight(e.target.value)}
            disabled={!graph.weighted}
            className="px-2 py-1.5 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900 disabled:opacity-40"
          />
        </div>
        <button
          type="button"
          onClick={handleAddEdge}
          className="w-full px-3 py-1.5 rounded-lg bg-[#1C2128] light:bg-slate-200 hover:bg-[#2B313A] light:hover:bg-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        >
          Add Edge {edgeU} {graph.directed ? '→' : '—'} {edgeV}
        </button>

        {/* Edge List quick remove */}
        <div className="max-h-28 overflow-y-auto space-y-1 pt-1">
          {graph.edges.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 text-[11px] font-mono text-[#E6EDF3] light:text-slate-800"
            >
              <span>
                {e.u} {graph.directed ? '→' : '—'} {e.v}
                {graph.weighted ? ` (w=${e.weight})` : ''}
              </span>
              <button
                type="button"
                onClick={() => setGraph((prev) => removeEdgeFromGraph(prev, e.id))}
                className="text-[#8B949E] hover:text-red-400"
                title="Delete edge"
                aria-label={`Delete edge ${e.u} ${e.v}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Edge-List Text Input */}
      <div className="space-y-2 border-t border-[#2B313A] light:border-slate-200 pt-3">
        <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
          Edge List (u v [w])
        </div>
        <textarea
          rows={3}
          aria-label="Graph edge list"
          value={edgeText}
          onChange={(e) => setEdgeText(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        />
        <button
          type="button"
          onClick={handleApplyEdgeText}
          className="w-full px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 hover:border-cyan-500 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        >
          Apply Edge List
        </button>
      </div>

      {builderError && (
        <div className="text-xs font-mono text-rose-400 light:text-rose-700">{builderError}</div>
      )}
    </div>
  );

  return (
    <WorkspaceShell
      categoryKey="graphs"
      categoryLabel="Graphs"
      explorerPath="/workspace/graphs/explorer"
      labPath="/workspace/graphs/compare"
      title={entry.name}
      description={entry.description}
      badges={[entry.category]}
      timeComplexity={entry.timeComplexity}
      spaceComplexity={entry.spaceComplexity}
      switcher={
        <select
          aria-label="Select graph algorithm"
          value={entry.id}
          onChange={(e) => navigate(`/workspace/graphs/${e.target.value}`)}
          className="px-3 py-1.5 rounded-lg bg-[#10151B] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
        >
          {GRAPH_INDEX.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      }
      notice={
        !compatibility.compatible && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-200 light:text-amber-900">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-400 light:text-amber-700" />
              <span>{compatibility.reason}</span>
            </div>
            <button
              type="button"
              onClick={handleLoadCompatiblePreset}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-mono text-xs font-semibold hover:bg-amber-400 shrink-0"
            >
              Load Compatible Preset
            </button>
          </div>
        )
      }
      narration={currentFrame?.message || 'Ready.'}
      canvasContent={
        compatibility.compatible ? (
          <GraphStudioVisualizer
            frame={currentFrame}
            onNodeMove={handleNodeMove}
            selectedVertex={selectedVertex}
            onVertexClick={setSelectedVertex}
          />
        ) : (
          <div className="h-[380px] rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-center text-sm text-[#8B949E] light:text-slate-600 p-6 text-center">
            Adjust graph settings (directed/weighted) or load a compatible preset to animate {entry.name}.
          </div>
        )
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
            setStepIndex((i) => Math.max(0, Math.min(frames.length - 1, i + 1)));
          }}
          onGoToStep={(idx) => {
            if (!Number.isFinite(idx)) return;
            setIsPlaying(false);
            setStepIndex(Math.max(0, Math.min(Math.trunc(idx), frames.length - 1)));
          }}
          onSpeedChange={(next) => {
            if (Number.isFinite(next) && next > 0 && next <= 4) setSpeed(next);
          }}
        />
      }
      inspectorPanels={[
        { id: 'builder', label: 'Builder', content: builderPanel },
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
            {entry.name} — Graph Properties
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
