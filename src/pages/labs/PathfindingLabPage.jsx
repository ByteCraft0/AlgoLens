import { useEffect, useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import {
  ROUTE_PRESETS,
  buildGridGraph,
  buildRoadGraph,
  runShortestPath,
} from '../../systems/routePlanner.js';
import { SystemsLabShell } from '../../components/systems/SystemsLabShell.jsx';
import { PlaybackControls } from '../../components/controls/PlaybackControls.jsx';

export default function PathfindingLabPage() {
  const defaultPreset = ROUTE_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState(defaultPreset.id);
  const [mode, setMode] = useState(defaultPreset.mode);
  const [allowDiagonal, setAllowDiagonal] = useState(false);
  const [directed, setDirected] = useState(false);
  const [primaryAlgo, setPrimaryAlgo] = useState('astar');

  // Grid state
  const [rows, setRows] = useState(defaultPreset.rows);
  const [cols, setCols] = useState(defaultPreset.cols);
  const [obstacles, setObstacles] = useState(() => new Set(defaultPreset.obstacles));
  const [startId, setStartId] = useState(defaultPreset.start);
  const [goalId, setGoalId] = useState(defaultPreset.goal);

  // Road network state
  const roadDefault = ROUTE_PRESETS.find((p) => p.mode === 'road');
  const [roadNodes, setRoadNodes] = useState(roadDefault.nodes);
  const [roadEdges, setRoadEdges] = useState(roadDefault.edges);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const resetPlayback = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };

  const graph = useMemo(() => {
    if (mode === 'grid') {
      return buildGridGraph({ rows, cols, obstacles, allowDiagonal });
    }
    return buildRoadGraph({ nodes: roadNodes, edges: roadEdges, directed });
  }, [mode, rows, cols, obstacles, allowDiagonal, roadNodes, roadEdges, directed]);

  const dijkstraResult = useMemo(
    () => runShortestPath({ graph, startId, goalId, algorithm: 'dijkstra' }),
    [graph, startId, goalId]
  );

  const astarResult = useMemo(
    () => runShortestPath({ graph, startId, goalId, algorithm: 'astar', heuristicMode: 'auto' }),
    [graph, startId, goalId]
  );

  const activeResult = primaryAlgo === 'astar' ? astarResult : dijkstraResult;
  const steps = activeResult.steps || [];
  const clampedStep = steps.length > 0
    ? Math.max(0, Math.min(stepIndex, steps.length - 1))
    : 0;

  useEffect(() => {
    if (!isPlaying) return undefined;

    if (clampedStep >= steps.length - 1) {
      setIsPlaying(false);
      return undefined;
    }

    const timer = setTimeout(() => {
      setStepIndex(previous =>
        Math.min(previous + 1, steps.length - 1)
      );
    }, Math.round(600 / speed));

    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, activeResult, steps.length, speed]);

  const togglePlayback = () => {
    if (steps.length <= 1) return;

    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (clampedStep >= steps.length - 1) {
      setStepIndex(0);
    }

    setIsPlaying(true);
  };

  const seekPlayback = (step) => {
    if (!Number.isFinite(step)) return;

    setIsPlaying(false);
    setStepIndex(
      Math.max(0, Math.min(
        Math.trunc(step), steps.length - 1
      ))
    );
  };
  const activeStep = steps[clampedStep] || null;

  const exploredSet = new Set(activeStep?.explored || []);
  const frontierSet = new Set(activeStep?.frontier || []);
  const pathSet = new Set(
    clampedStep >= steps.length - 1 && activeResult.reachable ? activeResult.path : []
  );

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setMode(preset.mode);
    setStartId(preset.start);
    setGoalId(preset.goal);
    resetPlayback();
    if (preset.mode === 'grid') {
      setRows(preset.rows);
      setCols(preset.cols);
      setObstacles(new Set(preset.obstacles));
    } else {
      setRoadNodes(preset.nodes);
      setRoadEdges(preset.edges);
    }
  };

  const toggleGridCell = (cellId) => {
    if (cellId === startId || cellId === goalId) return;
    setObstacles((prev) => {
      const next = new Set(prev);
      if (next.has(cellId)) next.delete(cellId);
      else next.add(cellId);
      return next;
    });
    resetPlayback();
  };

  const updateEdgeWeight = (edgeId, newWeight) => {
    setRoadEdges((prev) =>
      prev.map((e) => (e.id === edgeId ? { ...e, weight: Number(newWeight) } : e))
    );
    resetPlayback();
  };

  const toggleEdgeBlocked = (edgeId) => {
    setRoadEdges((prev) =>
      prev.map((e) => (e.id === edgeId ? { ...e, blocked: !e.blocked } : e))
    );
    resetPlayback();
  };

  const telemetry = [
    { label: 'Nodes Expanded', value: activeResult.telemetry?.nodesExpanded ?? 0 },
    { label: 'Edges Examined', value: activeResult.telemetry?.edgesExamined ?? 0 },
    { label: 'Relaxations', value: activeResult.telemetry?.relaxations ?? 0 },
    { label: 'Max Frontier', value: activeResult.telemetry?.maxFrontierSize ?? 0 },
    {
      label: 'Path Cost',
      value: activeResult.reachable ? activeResult.telemetry?.finalPathCost : 'Unreachable',
    },
    {
      label: 'Measured Time',
      value: activeResult.telemetry ? `${activeResult.telemetry.measuredMs} ms` : '—',
    },
  ];

  return (
    <SystemsLabShell
      title="Dijkstra & A* Route Planner"
      subtitle="Deterministic shortest-path simulation comparing Dijkstra and A* on identical grids and fictional weighted road networks."
      icon={Compass}
      accentClass="text-emerald-400 light:text-emerald-700"
      algorithmId="sys-pathfinding"
      relatedWorkspaceLink={{ label: 'Open Dijkstra Workspace →', to: '/workspace/graphs/dijkstra' }}
      presets={ROUTE_PRESETS}
      activePresetId={activePresetId}
      onSelectPreset={handleSelectPreset}
      onReset={() => handleSelectPreset(defaultPreset)}
      telemetry={telemetry}
      complexityNote="On grids, A* uses Manhattan (4-dir) or Octile (8-dir) admissible heuristics. On arbitrary user-weighted road networks, geometric distance is NOT guaranteed admissible, so A* falls back to h = 0. Negative edge weights are explicitly rejected. A* does not always expand fewer nodes (e.g. unreachable goals)."
    >
      {!activeResult.valid && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300 light:text-rose-800">
          {activeResult.error}
        </div>
      )}

      {/* Algorithm & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[#8B949E]">Active Trace:</span>
          {[
            { id: 'astar', label: 'A* Search' },
            { id: 'dijkstra', label: 'Dijkstra' },
          ].map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setPrimaryAlgo(a.id);
                resetPlayback();
              }}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                primaryAlgo === a.id
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                  : 'border-[#30363D] light:border-slate-300 text-[#8B949E] light:text-slate-700'
              }`}
            >
              {a.label}
            </button>
          ))}

          {mode === 'grid' ? (
            <label className="inline-flex items-center gap-1.5 ml-2 text-[#C9D1D9] light:text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowDiagonal}
                onChange={(e) => {
                  setAllowDiagonal(e.target.checked);
                  resetPlayback();
                }}
                className="accent-cyan-400"
              />
              <span>Allow Diagonal (Octile)</span>
            </label>
          ) : (
            <label className="inline-flex items-center gap-1.5 ml-2 text-[#C9D1D9] light:text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={directed}
                onChange={(e) => {
                  setDirected(e.target.checked);
                  resetPlayback();
                }}
                className="accent-cyan-400"
              />
              <span>Directed Roads</span>
            </label>
          )}
        </div>

        {/* Side-by-side comparison summary */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="text-[#8B949E]">
            Dijkstra: <strong className="text-[#E6EDF3] light:text-slate-900">{dijkstraResult.telemetry?.nodesExpanded ?? 0}</strong> expanded
          </span>
          <span className="text-[#8B949E]">
            A*: <strong className="text-cyan-400 light:text-cyan-700">{astarResult.telemetry?.nodesExpanded ?? 0}</strong> expanded
          </span>
        </div>
      </div>

      {/* Canvas + Road Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-4 space-y-3">
            <div className="text-xs font-mono text-[#E6EDF3] light:text-slate-800 border-b border-[#212830] light:border-slate-200 pb-2">
              {activeStep?.explanation || 'Ready'}
            </div>

            {mode === 'grid' ? (
              <div className="overflow-x-auto">
                <div
                  className="inline-grid gap-1"
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(28px, 36px))` }}
                >
                  {Array.from({ length: rows }).flatMap((_, r) =>
                    Array.from({ length: cols }).map((__, c) => {
                      const id = `${r},${c}`;
                      const isStart = id === startId;
                      const isGoal = id === goalId;
                      const isBlocked = obstacles.has(id);
                      const isPath = pathSet.has(id);
                      const isCurrent = activeStep?.currentNode === id;
                      const isExplored = exploredSet.has(id);
                      const isFrontier = frontierSet.has(id);

                      let cls = 'bg-[#161B22] light:bg-white border-[#30363D] light:border-slate-300 text-[#8B949E]';
                      let label = '';
                      if (isStart) {
                        cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-300 light:text-emerald-900 font-bold';
                        label = 'S';
                      } else if (isGoal) {
                        cls = 'bg-amber-500/25 border-amber-400 text-amber-300 light:text-amber-900 font-bold';
                        label = 'G';
                      } else if (isBlocked) {
                        cls = 'bg-[#30363D] light:bg-slate-700 border-[#3D444D] text-transparent';
                        label = '#';
                      } else if (isPath) {
                        cls = 'bg-cyan-500/30 border-cyan-400 text-cyan-200 light:text-cyan-900 font-bold';
                        label = '•';
                      } else if (isCurrent) {
                        cls = 'bg-pink-500/30 border-pink-400 text-pink-200';
                        label = '×';
                      } else if (isFrontier) {
                        cls = 'bg-indigo-500/20 border-indigo-400/60 text-indigo-300';
                      } else if (isExplored) {
                        cls = 'bg-sky-500/10 border-sky-500/30 text-sky-400/70';
                      }

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleGridCell(id)}
                          aria-label={`Grid cell ${id}${isStart ? ' Start' : isGoal ? ' Goal' : isBlocked ? ' Obstacle' : ''}`}
                          className={`h-8 rounded border text-[11px] font-mono flex items-center justify-center transition-colors ${cls}`}
                        >
                          {label}
                        </button>
                      );
                    })
                  )}
                </div>
                <p className="text-[11px] text-[#8B949E] mt-2">
                  Click any non-terminal cell to toggle obstacles. S = Start, G = Destination.
                </p>
              </div>
            ) : (
              <svg viewBox="0 0 500 280" className="w-full h-64 rounded-lg bg-[#010409] light:bg-white border border-[#212830] light:border-slate-200">
                {roadEdges.map((e) => {
                  const u = roadNodes.find((n) => n.id === e.from);
                  const v = roadNodes.find((n) => n.id === e.to);
                  if (!u || !v) return null;
                  const onPath =
                    pathSet.has(e.from) &&
                    pathSet.has(e.to) &&
                    Math.abs(activeResult.path.indexOf(e.from) - activeResult.path.indexOf(e.to)) === 1;
                  const stroke = e.blocked ? '#30363D' : onPath ? '#22D3EE' : '#4B5563';
                  return (
                    <g key={e.id}>
                      <line
                        x1={u.x}
                        y1={u.y}
                        x2={v.x}
                        y2={v.y}
                        stroke={stroke}
                        strokeWidth={onPath ? 3.5 : 1.8}
                        strokeDasharray={e.blocked ? '4 4' : undefined}
                      />
                      <text
                        x={(u.x + v.x) / 2}
                        y={(u.y + v.y) / 2 - 6}
                        textAnchor="middle"
                        fill="#9CA3AF"
                        fontSize="11"
                        fontFamily="monospace"
                      >
                        {e.blocked ? 'X' : e.weight}
                      </text>
                    </g>
                  );
                })}
                {roadNodes.map((n) => {
                  const isStart = n.id === startId;
                  const isGoal = n.id === goalId;
                  const isPath = pathSet.has(n.id);
                  const isExplored = exploredSet.has(n.id);
                  const fill = isStart
                    ? '#10B981'
                    : isGoal
                      ? '#F59E0B'
                      : isPath
                        ? '#22D3EE'
                        : isExplored
                          ? '#3B82F6'
                          : '#1F2937';
                  return (
                    <g key={n.id}>
                      <circle cx={n.x} cy={n.y} r="18" fill={fill} stroke="#E6EDF3" strokeWidth="1.5" />
                      <text
                        x={n.x}
                        y={n.y + 4}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {n.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {steps.length > 0 && (
            <PlaybackControls
              isPlaying={isPlaying}
              isCompleted={clampedStep >= steps.length - 1}
              status={clampedStep >= steps.length - 1
                ? 'completed'
                : isPlaying ? 'playing' : 'paused'}
              currentStep={clampedStep}
              totalSteps={steps.length}
              speed={speed}
              onTogglePlay={togglePlayback}
              onRestart={resetPlayback}
              onPrevStep={() => seekPlayback(clampedStep - 1)}
              onNextStep={() => seekPlayback(clampedStep + 1)}
              onGoToStep={seekPlayback}
              onSpeedChange={(value) => {
                if ([0.25, 0.5, 1, 1.5, 2, 4].includes(value)) {
                  setSpeed(value);
                }
              }}
            />
          )}
        </div>

        {/* Right Side: Road Weights / Start-Goal Controls */}
        <div className="lg:col-span-4 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
          <h2 className="text-xs font-mono uppercase text-[#8B949E]">
            {mode === 'road' ? 'Editable Road Weights' : 'Route Endpoints'}
          </h2>

          {mode === 'road' ? (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {roadEdges.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-xs font-mono"
                >
                  <span className="text-[#E6EDF3] light:text-slate-800">
                    {e.from}–{e.to}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={e.weight}
                      onChange={(ev) => updateEdgeWeight(e.id, ev.target.value)}
                      aria-label={`Weight for ${e.from} to ${e.to}`}
                      className="w-16 px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#E6EDF3] light:text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => toggleEdgeBlocked(e.id)}
                      className={`px-2 py-0.5 rounded text-[10px] ${
                        e.blocked
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-[#212830] light:bg-slate-200 text-[#8B949E]'
                      }`}
                    >
                      {e.blocked ? 'Blocked' : 'Open'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 text-xs font-mono">
              <div>Start Cell: {startId}</div>
              <div>Goal Cell: {goalId}</div>
              <div>Obstacles: {obstacles.size}</div>
            </div>
          )}
        </div>
      </div>
    </SystemsLabShell>
  );
}
