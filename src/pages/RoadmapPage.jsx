import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Map, ArrowRight, RotateCcw } from 'lucide-react';
import {
  getStoredProgress,
  updateTopicProgress,
  resetStoredProgress,
} from '../services/storageService.js';

const ROADMAP_TOPICS = [
  {
    id: 'fundamentals',
    title: '1. Programming Fundamentals',
    category: 'Fundamentals',
    description: 'Variables, loops, conditionals, pointers, references, and memory allocation.',
    defaultStatus: 'available',
    link: '/complexity',
    actionText: 'Review Complexity',
  },
  {
    id: 'arrays',
    title: '2. Arrays & Sequences',
    category: 'Fundamentals',
    description: 'Contiguous memory, random indexing, bounds checking, and array manipulations.',
    defaultStatus: 'available',
    link: '/workspace/arrays',
    actionText: 'Open Engine Harness',
  },
  {
    id: 'strings',
    title: '3. String Algorithms (15 / 15 Complete — Phase 02.4)',
    category: 'Fundamentals',
    description:
      'Complete Phase 02.4 string curriculum: Naive Pattern Matching, KMP, Rabin-Karp, Z-Algorithm, Boyer-Moore, Horspool, Finite Automaton, Manacher, Longest Common Prefix, Expand-Around-Center Palindrome, String Rotation, Periodicity, Run-Length Encoding, Anagram Checking, and Isomorphic Strings.',
    defaultStatus: 'available',
    link: '/workspace/strings/explorer',
    actionText: 'Open String Explorer (15)',
  },
  {
    id: 'searching',
    title: '4. Searching Algorithms (20 / 20 Complete — Phase 02.1)',
    category: 'Fundamentals',
    description:
      'Complete Phase 02.1 searching curriculum: Linear, Sentinel Linear, Iterative/Recursive Binary, Jump, Interpolation, Exponential, Fibonacci, Ternary, Uniform Binary, Meta Binary, Galloping, Indexed Sequential, First/Last Occurrence, Lower/Upper Bound, Rotated, Nearly Sorted, and Sorted 2D Matrix Search.',
    defaultStatus: 'available',
    link: '/workspace/searching/explorer',
    actionText: 'Open Searching Explorer (20)',
  },
  {
    id: 'sliding-window', title: 'Sliding Window (Phase 02.3)', category: 'Fundamentals',
    description: 'Explore 15 fixed and variable window techniques for arrays and strings.',
    defaultStatus: 'available', link: '/workspace/sliding-window/explorer', actionText: 'Open Sliding Window Explorer',
  },
  {
    id: 'two-pointers',
    title: '5. Two-Pointer Techniques (14 / 14 Complete — Phase 02.2)',
    category: 'Fundamentals',
    description:
      'Complete Phase 02.2 curriculum: Pair with Target Sum, Container With Most Water, Trapping Rain Water, Reverse Array, Squares of Sorted Array, Remove Duplicates, Remove Element, Move Zeroes, Merge & Intersection of Sorted Arrays, Three Sum, Four Sum, Dutch National Flag, and Partition Array.',
    defaultStatus: 'available',
    link: '/workspace/two-pointers/explorer',
    actionText: 'Open Two-Pointer Explorer (14)',
  },
  {
    id: 'sorting',
    title: '6. Sorting Algorithms (25 / 25 Complete — Phase 01)',
    category: 'Fundamentals',
    description:
      'Complete Phase 01 sorting curriculum: all 25 algorithms across Comparison, Non-Comparison (Counting, Radix, Pigeonhole), Distribution (Bucket), Networks (Bitonic, Odd-Even), Tree Sort, and Hybrids (TimSort, IntroSort).',
    defaultStatus: 'available',
    link: '/workspace/sorting/explorer',
    actionText: 'Open Sorting Explorer (25)',
  },
  {
    id: 'linked-lists',
    title: '6. Linked Lists',
    category: 'Linear Data Structures',
    description: 'Node pointer dynamics: Singly, doubly, circular lists, and fast/slow pointer cycles.',
    defaultStatus: 'planned',
    link: '/workspace/linked-lists',
    actionText: 'View Planned Topic',
  },
  {
    id: 'stacks-queues',
    title: '7. Stacks and Queues',
    category: 'Linear Data Structures',
    description: 'LIFO and FIFO execution, circular buffers, monotonic stacks, and deque mechanics.',
    defaultStatus: 'planned',
    link: '/workspace/stacks',
    actionText: 'View Planned Topic',
  },
  {
    id: 'trees',
    title: '8. Trees & Hierarchical Structures',
    category: 'Non-Linear Data Structures',
    description: 'Binary trees, binary search trees (BST), balanced AVL trees, and traversals.',
    defaultStatus: 'planned',
    link: '/workspace/trees',
    actionText: 'View Planned Topic',
  },
  {
    id: 'graphs',
    title: '9. Graphs & Network Traversals',
    category: 'Non-Linear Data Structures',
    description: 'Adjacency lists/matrices, BFS, DFS, shortest path (Dijkstra), and minimum spanning trees.',
    defaultStatus: 'planned',
    link: '/workspace/graphs',
    actionText: 'View Planned Topic',
  },
  {
    id: 'hashing',
    title: '10. Hashing & Collision Handling',
    category: 'Non-Linear Data Structures',
    description: 'Hash functions, load factors, separate chaining, and open addressing probing.',
    defaultStatus: 'planned',
    link: '/workspace/hashing',
    actionText: 'View Planned Topic',
  },
  {
    id: 'recursion',
    title: '11. Recursion & Call Stacks',
    category: 'Advanced Algorithms',
    description: 'Call stack frames, activation records, recurrence relations, and base conditions.',
    defaultStatus: 'planned',
    link: '/workspace/recursion',
    actionText: 'View Planned Topic',
  },
  {
    id: 'backtracking',
    title: '12. Backtracking',
    category: 'Advanced Algorithms',
    description: 'State space trees, exhaustive search with pruning (N-Queens, Sudoku, Subsets).',
    defaultStatus: 'planned',
    link: '/workspace/backtracking',
    actionText: 'View Planned Topic',
  },
  {
    id: 'greedy',
    title: '13. Greedy Algorithms',
    category: 'Advanced Algorithms',
    description: 'Local greedy choice property, optimal substructure, fractional knapsack, Huffman.',
    defaultStatus: 'planned',
    link: '/workspace/greedy',
    actionText: 'View Planned Topic',
  },
  {
    id: 'dp',
    title: '14. Dynamic Programming',
    category: 'Advanced Algorithms',
    description: 'Overlapping subproblems, memoization vs tabulation, state transitions, and knapsack.',
    defaultStatus: 'planned',
    link: '/workspace/dp',
    actionText: 'View Planned Topic',
  },
];

export function RoadmapPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [resetConfirm, setResetConfirm] = useState(false);

  useEffect(() => {
    setProgress(getStoredProgress());
  }, []);

  const getTopicStatus = (topic) => {
    const userStatus = progress.topics?.[topic.id]?.status;
    return userStatus || topic.defaultStatus;
  };

  const handleStatusToggle = (topicId) => {
    const current = progress.topics?.[topicId]?.status || 'planned';
    let next = 'in_progress';
    if (current === 'in_progress') next = 'completed';
    else if (current === 'completed') next = 'planned';

    const updated = updateTopicProgress(topicId, next);
    setProgress(updated);
  };

  const handleReset = () => {
    const def = resetStoredProgress();
    setProgress(def);
    setResetConfirm(false);
  };

  const completedCount = Object.values(progress.topics || {}).filter(
    (t) => t.status === 'completed'
  ).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#30363D] pb-5 gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400 text-xs font-mono mb-1">
            <Map className="w-4 h-4" />
            <span>Structured Computer Science Curriculum</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Learning Roadmap
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#8B949E] max-w-2xl">
            A step-by-step master progression from data structure foundations to advanced algorithmic
            optimization. Track your genuine learning milestones locally.
          </p>
        </div>

        {/* Reset Progress Action */}
        <div className="flex items-center">
          {resetConfirm ? (
            <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-red-400">Confirm reset?</span>
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-0.5 rounded text-xs bg-red-500 text-white font-medium hover:bg-red-600"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setResetConfirm(false)}
                className="px-2 py-0.5 rounded text-xs text-[#8B949E] hover:text-[#E6EDF3]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setResetConfirm(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs text-[#8B949E] hover:text-[#E6EDF3] bg-[#161B22] border border-[#30363D] hover:border-indigo-500/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Progress</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Summary Card */}
      <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
            Master Progress Overview
          </div>
          <div className="text-xl font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] mt-1 flex items-baseline space-x-2">
            <span>{completedCount}</span>
            <span className="text-sm font-normal text-[#8B949E]">
              of {ROADMAP_TOPICS.length} curriculum topics completed
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="text-[#8B949E]">Completed</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="text-[#8B949E]">In Progress</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
            <span className="text-[#8B949E]">Available</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8B949E]" />
            <span className="text-[#8B949E]">Planned</span>
          </div>
        </div>
      </div>

      {/* Roadmap List */}
      <div className="space-y-3">
        {ROADMAP_TOPICS.map((topic) => {
          const status = getTopicStatus(topic);
          const isCompleted = status === 'completed';
          const isInProgress = status === 'in_progress';
          const isAvailable = status === 'available';

          return (
            <div
              key={topic.id}
              className={`p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isCompleted
                  ? 'bg-emerald-500/5 border-emerald-500/30'
                  : isInProgress
                  ? 'bg-amber-500/5 border-amber-500/30'
                  : 'bg-[#161B22] dark:bg-[#161B22] light:bg-white border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]'
              }`}
            >
              {/* Left Details */}
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1C2128] text-[#8B949E] border border-[#30363D]">
                    {topic.category}
                  </span>
                  {isCompleted && (
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                      Completed
                    </span>
                  )}
                  {isInProgress && (
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                      In Progress
                    </span>
                  )}
                  {isAvailable && !isCompleted && !isInProgress && (
                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
                      Available
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  {topic.title}
                </h3>
                <p className="text-xs text-[#8B949E] leading-relaxed max-w-2xl">
                  {topic.description}
                </p>
              </div>

              {/* Right Actions */}
              <div className="flex items-center space-x-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => handleStatusToggle(topic.id)}
                  title="Cycle status: Planned → In Progress → Completed"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#30363D] hover:border-indigo-500 text-[#8B949E] hover:text-[#E6EDF3] transition-colors"
                >
                  {isCompleted ? 'Mark Incomplete' : isInProgress ? 'Mark Completed' : 'Start Topic'}
                </button>

                <Link
                  to={topic.link}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                >
                  <span>{topic.actionText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
