/**
 * @file GraphWorkspacePage.jsx
 * Unified Interactive Graph Studio for Phase 05 (All 20 Graph Algorithms).
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Plus,
  Trash2,
  AlertTriangle,
  GitBranch,
  Scale,
} from 'lucide-react';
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

const LANG_TABS = [
  { key: 'c', label: 'C99' },
  { key: 'cpp', label: 'C++17' },
  { key: 'python', label: 'Python' },
  { key: 'javascript', label: 'JavaScript' },
  { key: 'java', label: 'Java' },
];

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
  const [speedMs, setSpeedMs] = useState(550);

  // Interactive builder controls
  const [newVertex, setNewVertex] = useState('');
  const [edgeU, setEdgeU] = useState('A');
  const [edgeV, setEdgeV] = useState('B');
  const [edgeWeight, setEdgeWeight] = useState('1');
  const [selectedVertex, setSelectedVertex] = useState(null);
  const [builderError, setBuilderError] = useState(null);
  const [edgeText, setEdgeText] = useState(() => formatGraphEdgeList(saved?.graph || createPresetGraph(entry.defaultPreset)));

  // Code viewer state
  const [activeLang, setActiveLang] = useState('c');
  const [sources, setSources] = useState({});

  useEffect(() => {
    studio?.setSession('default', { graph, sourceVertex });
  }, [graph, sourceVertex, studio]);

  useEffect(() => {
    setEdgeText(formatGraphEdgeList(graph));
    if (graph.vertices.length > 0 && !graph.vertices.includes(sourceVertex)) {
      setSourceVertex(graph.vertices[0]);
    }
    if (graph.vertices.length > 0 && !graph.vertices.includes(edgeU)) {
      setEdgeU(graph.vertices[0]);
    }
    if (graph.vertices.length > 1 && !graph.vertices.includes(edgeV)) {
      setEdgeV(graph.vertices[1]);
    }
  }, [graph, sourceVertex, edgeU, edgeV]);

  useEffect(() => {
    let cancelled = false;
    const adapter = createGraphAdapter(entry.id);
    if (!adapter) return;
    adapter.loadSources().then((loaded) => {
      if (!cancelled) setSources(loaded || {});
    });
    return () => {
      cancelled = true;
    };
  }, [entry.id]);

  const execution = useMemo(() => {
    return runGraphAlgorithm(entry.id, graph, { source: sourceVertex });
  }, [entry.id, graph, sourceVertex]);

  const frames = execution.frames || [];
  const clampedStep = Math.min(stepIndex, Math.max(0, frames.length - 1));
  const currentFrame = frames[clampedStep] || null;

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
    const timer = setTimeout(() => {
      setStepIndex((i) => Math.min(frames.length - 1, i + 1));
    }, speedMs);
    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, frames.length, speedMs]);

  const handleLoadCompatiblePreset = () => {
    setGraph(createPresetGraph(entry.defaultPreset));
    setBuilderError(null);
  };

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
    const res = addEdgeToGraph(graph, edgeU, edgeV, Number(edgeWeight));
    if (res.error) {
      setBuilderError(res.error);
    } else {
      setGraph(res.graph);
      setBuilderError(null);
    }
  };

  const handleApplyEdgeText = () => {
    const parsed = parseGraphText(graph.vertices.join(' '), edgeText, {
      directed: graph.directed,
      weighted: graph.weighted,
    });
    setGraph(parsed);
    setBuilderError(null);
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 text-[#E6EDF3]">
      {/* Header & Algorithm Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#30363D] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#8B949E]">
            <Link to="/workspace/graphs/explorer" className="hover:text-[#58A6FF]">
              Graph Explorer
            </Link>
            <span>/</span>
            <span className="text-[#58A6FF]">{entry.category}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">{entry.name}</h1>
          <p className="text-sm text-[#8B949E] mt-1">{entry.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select graph algorithm"
            value={entry.id}
            onChange={(e) => navigate(`/workspace/graphs/${e.target.value}`)}
            className="px-3 py-2 rounded-lg bg-[#161B22] border border-[#30363D] text-xs font-mono text-[#E6EDF3]"
          >
            {GRAPH_INDEX.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <Link
            to="/workspace/graphs/compare"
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

      {/* Compatibility Alert if Current Graph violates algorithm constraints */}
      {!compatibility.compatible && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-200">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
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
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: Visualization & Playback */}
        <div className="xl:col-span-2 space-y-4">
          {compatibility.compatible ? (
            <GraphStudioVisualizer
              frame={currentFrame}
              onNodeMove={handleNodeMove}
              selectedVertex={selectedVertex}
              onVertexClick={setSelectedVertex}
            />
          ) : (
            <div className="h-[380px] rounded-xl border border-[#30363D] bg-[#0D1117] flex items-center justify-center text-sm text-[#8B949E] p-6 text-center">
              Adjust graph settings (directed/weighted) or load a compatible preset to animate {entry.name}.
            </div>
          )}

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
                {req?.requiresSource && (
                  <label className="flex items-center gap-1.5 text-[#8B949E]">
                    Source:
                    <select
                      value={sourceVertex}
                      onChange={(e) => setSourceVertex(e.target.value)}
                      className="px-2 py-1 rounded bg-[#0D1117] border border-[#30363D] text-[#E6EDF3]"
                    >
                      {graph.vertices.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex items-center gap-1.5 text-[#8B949E]">
                  Speed:
                  <select
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-[#0D1117] border border-[#30363D] text-[#E6EDF3]"
                  >
                    <option value={950}>0.5x</option>
                    <option value={550}>1x</option>
                    <option value={250}>2x</option>
                  </select>
                </label>
                <span className="text-[#8B949E]">
                  Step {frames.length > 0 ? clampedStep + 1 : 0} / {frames.length}
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-[#0D1117] border border-[#30363D] px-3 py-2 text-xs font-mono text-[#79C0FF]">
              {currentFrame?.message || 'Ready.'}
            </div>
          </div>
        </div>

        {/* Right: Interactive Graph Builder */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#58A6FF]" />
                Interactive Graph Builder
              </h2>
              <select
                aria-label="Layout mode"
                value={graph.layoutMode}
                onChange={(e) =>
                  setGraph((prev) =>
                    createGraph({ ...prev, positions: {}, layoutMode: e.target.value })
                  )
                }
                className="px-2 py-1 rounded bg-[#0D1117] border border-[#30363D] text-xs font-mono"
              >
                <option value="circular">Circular</option>
                <option value="force">Force-Directed</option>
                <option value="layered">Layered DAG</option>
                <option value="grid">Grid</option>
              </select>
            </div>

            {/* Presets & Mode Toggles */}
            <div className="space-y-2">
              <label className="block text-[11px] font-mono text-[#8B949E]">Preset Graph</label>
              <select
                aria-label="Load preset graph"
                onChange={(e) => setGraph(createPresetGraph(e.target.value))}
                defaultValue={entry.defaultPreset}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-mono"
              >
                {Object.values(GRAPH_PRESETS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-4 pt-1 text-xs font-mono">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={graph.directed}
                    onChange={(e) =>
                      setGraph((prev) => createGraph({ ...prev, directed: e.target.checked }))
                    }
                  />
                  Directed
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={graph.weighted}
                    onChange={(e) =>
                      setGraph((prev) => createGraph({ ...prev, weighted: e.target.checked }))
                    }
                  />
                  Weighted
                </label>
              </div>
            </div>

            {/* Add / Remove Vertex */}
            <div className="space-y-2 border-t border-[#30363D] pt-3">
              <div className="text-[11px] font-mono text-[#8B949E]">Vertices ({graph.vertices.length})</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newVertex}
                  onChange={(e) => setNewVertex(e.target.value)}
                  placeholder="Label (e.g. H)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddVertex}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-xs font-mono"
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
                  className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-mono"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Selected ({selectedVertex})
                </button>
              )}
            </div>

            {/* Add Edge */}
            <div className="space-y-2 border-t border-[#30363D] pt-3">
              <div className="text-[11px] font-mono text-[#8B949E]">Add / Update Edge ({graph.edges.length})</div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={edgeU}
                  onChange={(e) => setEdgeU(e.target.value)}
                  className="px-2 py-1.5 rounded bg-[#0D1117] border border-[#30363D] text-xs font-mono"
                >
                  {graph.vertices.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <select
                  value={edgeV}
                  onChange={(e) => setEdgeV(e.target.value)}
                  className="px-2 py-1.5 rounded bg-[#0D1117] border border-[#30363D] text-xs font-mono"
                >
                  {graph.vertices.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={edgeWeight}
                  onChange={(e) => setEdgeWeight(e.target.value)}
                  disabled={!graph.weighted}
                  className="px-2 py-1.5 rounded bg-[#0D1117] border border-[#30363D] text-xs font-mono disabled:opacity-40"
                />
              </div>
              <button
                type="button"
                onClick={handleAddEdge}
                className="w-full px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-xs font-mono"
              >
                Add Edge {edgeU} {graph.directed ? '→' : '—'} {edgeV}
              </button>

              {/* Edge List quick remove */}
              <div className="max-h-28 overflow-y-auto space-y-1 pt-1">
                {graph.edges.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between px-2 py-1 rounded bg-[#0D1117] border border-[#21262D] text-[11px] font-mono"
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
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Edge-List Text Input */}
            <div className="space-y-2 border-t border-[#30363D] pt-3">
              <div className="text-[11px] font-mono text-[#8B949E]">Edge List (u v [w])</div>
              <textarea
                rows={3}
                value={edgeText}
                onChange={(e) => setEdgeText(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleApplyEdgeText}
                className="w-full px-3 py-1.5 rounded-lg border border-[#30363D] hover:border-[#58A6FF] text-xs font-mono"
              >
                Apply Edge List
              </button>
            </div>

            {builderError && (
              <div className="text-xs font-mono text-red-400">{builderError}</div>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Language Educational Code Viewer */}
      <div className="rounded-xl border border-[#30363D] bg-[#161B22] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#30363D] bg-[#0D1117]">
          <span className="text-xs font-mono text-[#8B949E]">
            Canonical Reference Implementation
          </span>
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
