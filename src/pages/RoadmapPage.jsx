import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Map, ArrowRight, RotateCcw, CheckCircle2, Circle, Clock } from 'lucide-react';
import {
  getStoredProgress,
  updateTopicProgress,
  resetStoredProgress,
} from '../services/storageService.js';
import { getCurriculumSummary } from '../data/curriculumSummary.js';
import { getCategoryTheme } from '../styles/categoryTheme.js';

export function RoadmapPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [resetConfirm, setResetConfirm] = useState(false);

  const summary = useMemo(() => getCurriculumSummary(), []);

  useEffect(() => {
    setProgress(getStoredProgress());
  }, []);

  const roadmapStages = useMemo(() => {
    const countMap = Object.fromEntries(summary.families.map((f) => [f.key, f.count]));
    return [
      {
        stage: 'Stage 01 • Fundamentals',
        id: 'fundamentals',
        familyKey: 'searching',
        title: 'Asymptotic Foundations & Array Harness',
        entriesCount: 1,
        prerequisites: 'None — recommended entry point',
        description:
          'Understand asymptotic bounds (O, Ω, Θ), contiguous array access, and deterministic execution frames.',
        link: '/complexity',
        secondaryLink: '/workspace/arrays',
        actionText: 'Complexity Lab',
      },
      {
        stage: 'Stage 02 • Sequences',
        id: 'sequences-two-pointers',
        familyKey: 'twoPointers',
        title: 'Two Pointers, Sliding Window & Strings',
        entriesCount: (countMap.twoPointers || 0) + (countMap.slidingWindow || 0) + (countMap.strings || 0),
        prerequisites: 'Arrays & Asymptotic Bounds',
        description:
          'Linear-time index convergence, fixed/variable sliding windows, KMP prefix functions, Z-Algorithm, and palindromes.',
        link: '/workspace/two-pointers/explorer',
        secondaryLink: '/workspace/strings/explorer',
        actionText: 'Open Two Pointers (14)',
      },
      {
        stage: 'Stage 03 • Sorting & Searching',
        id: 'sorting-searching',
        familyKey: 'sorting',
        title: 'Sorting & Searching Algorithms',
        entriesCount: (countMap.sorting || 0) + (countMap.searching || 0),
        prerequisites: 'Loop Invariants & Divide-and-Conquer',
        description:
          'All 25 sorting algorithms (Bubble through TimSort/IntroSort) and 20 searching algorithms (Linear, Binary, Interpolation, 2D Matrix).',
        link: '/workspace/sorting/explorer',
        secondaryLink: '/workspace/searching/explorer',
        actionText: 'Open Sorting Explorer (25)',
      },
      {
        stage: 'Stage 04 • Linear Structures',
        id: 'linear-structures',
        familyKey: 'dataStructures',
        title: 'Linked Lists, Stacks, Queues & Deques',
        entriesCount: countMap.dataStructures || 0,
        prerequisites: 'Dynamic Memory & Pointer Mechanics',
        description:
          'Singly/doubly/circular linked lists, Floyd cycle detection, LIFO stacks, expression evaluation, FIFO queues, and deques.',
        link: '/workspace/data-structures/explorer',
        secondaryLink: '/workspace/data-structures/compare',
        actionText: 'Open Linked Structures (25)',
      },
      {
        stage: 'Stage 05 • Trees & Hashing',
        id: 'trees-hashing',
        familyKey: 'trees',
        title: 'Hierarchical Trees & Hash Tables',
        entriesCount: (countMap.trees || 0) + (countMap.hashing || 0),
        prerequisites: 'Recursion & Pointer Structures',
        description:
          'Binary trees, BST, AVL rotations, Red-Black trees, Heaps, Tries, Segment/Fenwick trees, and collision resolution strategies.',
        link: '/workspace/trees/explorer',
        secondaryLink: '/workspace/hashing/hash-separate-chaining',
        actionText: 'Open Trees & Hashing (25)',
      },
      {
        stage: 'Stage 06 • Graphs & Networks',
        id: 'graphs',
        familyKey: 'graphs',
        title: 'Graph Traversals, Shortest Paths & MSTs',
        entriesCount: countMap.graphs || 0,
        prerequisites: 'Queues, Priority Queues & Trees',
        description:
          'BFS, DFS, topological ordering, Dijkstra, Bellman-Ford, Floyd-Warshall, Prim, Kruskal, Kosaraju/Tarjan SCCs, and Union-Find.',
        link: '/workspace/graphs/explorer',
        secondaryLink: '/workspace/graphs/compare',
        actionText: 'Open Graph Explorer (20)',
      },
      {
        stage: 'Stage 07 • Advanced Paradigms',
        id: 'advanced',
        familyKey: 'advanced',
        title: 'Recursion, Backtracking, Greedy & Dynamic Programming',
        entriesCount: countMap.advanced || 0,
        prerequisites: 'Trees, Graphs & Asymptotic Analysis',
        description:
          'Recursion trees, N-Queens, Sudoku, Huffman coding, 0/1 Knapsack, LCS, Edit Distance, Coin Change, and Matrix Chain Multiplication.',
        link: '/workspace/advanced/explorer',
        secondaryLink: '/workspace/advanced/compare',
        actionText: 'Open Advanced Explorer (25)',
      },
    ];
  }, [summary.families]);

  const getPersonalStatus = (stageId) => {
    return progress.topics?.[stageId]?.status || 'not_started';
  };

  const handleStatusToggle = (stageId) => {
    const current = getPersonalStatus(stageId);
    let next = 'in_progress';
    if (current === 'in_progress') next = 'completed';
    else if (current === 'completed') next = 'available';

    const updated = updateTopicProgress(stageId, next);
    setProgress(updated);
  };

  const handleReset = () => {
    const def = resetStoredProgress();
    setProgress(def);
    setResetConfirm(false);
  };

  const completedStages = roadmapStages.filter(
    (s) => getPersonalStatus(s.id) === 'completed'
  ).length;
  const inProgressStages = roadmapStages.filter(
    (s) => getPersonalStatus(s.id) === 'in_progress'
  ).length;
  const nextStage =
    roadmapStages.find((s) => getPersonalStatus(s.id) !== 'completed') || roadmapStages[0];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#2B313A] light:border-slate-200 pb-5 gap-4">
        <div>
          <div className="flex items-center space-x-2 text-cyan-400 light:text-cyan-700 text-xs font-mono mb-1">
            <Map className="w-4 h-4" />
            <span>Structured Computer Science Curriculum</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Learning Roadmap
          </h1>
          <p className="mt-1.5 text-sm text-[#8B949E] light:text-slate-600 max-w-2xl leading-relaxed">
            All {summary.totalCurriculumEntries} curriculum algorithms across 10 hubs are available to study in any order. Track your personal stage milestones locally.
          </p>
        </div>

        {/* Reset Progress Action */}
        <div className="flex items-center gap-2 shrink-0">
          {resetConfirm ? (
            <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/25 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-red-400 light:text-red-700">Confirm reset?</span>
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-0.5 rounded text-xs bg-red-600 text-white font-medium hover:bg-red-500"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setResetConfirm(false)}
                className="px-2 py-0.5 rounded text-xs text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setResetConfirm(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 hover:border-cyan-500/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Progress</span>
            </button>
          )}
        </div>
      </div>

      {/* Platform Readiness vs Personal Progress Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Personal Roadmap Progress
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900">
            {completedStages}{' '}
            <span className="text-xs font-normal text-[#8B949E] light:text-slate-600">
              / {roadmapStages.length} stages completed
            </span>
          </div>
          <div className="text-xs text-[#8B949E] light:text-slate-600">
            {inProgressStages > 0 ? `${inProgressStages} stage(s) in progress` : 'Mark stages below as you study'}
          </div>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            Curriculum Availability
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400 light:text-emerald-700">
            {summary.totalCurriculumEntries}{' '}
            <span className="text-xs font-normal text-[#8B949E] light:text-slate-600">
              / {summary.totalCurriculumEntries} ready
            </span>
          </div>
          <div className="text-xs text-[#8B949E] light:text-slate-600">
            100% implemented — no locked prerequisites
          </div>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-600">
            {completedStages > 0 ? 'Continue Learning' : 'Start Learning'}
          </div>
          <Link
            to={nextStage.link}
            className="inline-flex items-center justify-between px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold algolens-press"
          >
            <span className="truncate">{nextStage.actionText}</span>
            <ArrowRight className="w-4 h-4 shrink-0 ml-2" />
          </Link>
        </div>
      </div>

      {/* Connected 7-Stage Learning Path */}
      <div className="relative space-y-3">
        {roadmapStages.map((stage, idx) => {
          const status = getPersonalStatus(stage.id);
          const isCompleted = status === 'completed';
          const isInProgress = status === 'in_progress';
          const theme = getCategoryTheme(stage.familyKey);

          return (
            <div key={stage.id} className="relative flex gap-3 sm:gap-4 items-stretch">
              {/* Vertical Path Connector */}
              <div className="hidden sm:flex flex-col items-center pt-5">
                <div
                  className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 light:bg-emerald-100 light:text-emerald-700'
                      : isInProgress
                        ? 'bg-amber-500/20 border-amber-400 text-amber-400 light:bg-amber-100 light:text-amber-700'
                        : 'bg-[#141920] light:bg-white border-[#2B313A] light:border-slate-300 text-[#8B949E]'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : isInProgress ? (
                    <Clock className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3 h-3" />
                  )}
                </div>
                {idx < roadmapStages.length - 1 && (
                  <svg className="w-2 flex-1 my-1" viewBox="0 0 8 40" preserveAspectRatio="none" aria-hidden="true">
                    <line
                      x1="4"
                      y1="0"
                      x2="4"
                      y2="40"
                      pathLength="1"
                      stroke={isCompleted ? '#34D399' : '#30363D'}
                      strokeWidth="2"
                      strokeDasharray={isCompleted ? 'none' : '3 3'}
                      className="algolens-path-draw-active"
                    />
                  </svg>
                )}
              </div>

              {/* Stage Card */}
              <div
                className={`flex-1 rounded-xl border p-4 sm:p-5 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  isCompleted
                    ? 'bg-emerald-500/5 border-emerald-500/35 light:bg-emerald-50/70 light:border-emerald-300'
                    : isInProgress
                      ? 'bg-amber-500/5 border-amber-500/35 light:bg-amber-50/70 light:border-amber-300'
                      : 'bg-[#141920] light:bg-white border-[#2B313A] light:border-slate-200'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${theme.badge}`}>
                      {stage.stage}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded bg-[#10151B] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-emerald-400 light:text-emerald-700">
                      Available • {stage.entriesCount} {stage.entriesCount === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
                    {stage.title}
                  </h2>

                  <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed max-w-2xl">
                    {stage.description}
                  </p>

                  <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-500">
                    Recommended foundation: {stage.prerequisites}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStatusToggle(stage.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                      isCompleted
                        ? 'border-emerald-500/40 text-emerald-400 light:text-emerald-700 bg-emerald-500/10'
                        : isInProgress
                          ? 'border-amber-500/40 text-amber-400 light:text-amber-700 bg-amber-500/10'
                          : 'border-[#2B313A] light:border-slate-300 text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900'
                    }`}
                  >
                    {isCompleted ? '✓ Completed' : isInProgress ? 'In Progress' : 'Mark Started'}
                  </button>

                  <Link
                    to={stage.link}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C2128] light:bg-slate-900 hover:bg-[#2B313A] light:hover:bg-slate-800 text-[#E6EDF3] light:text-white text-xs font-semibold border border-[#30363D] light:border-slate-900 transition-colors algolens-press"
                  >
                    <span>{stage.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
