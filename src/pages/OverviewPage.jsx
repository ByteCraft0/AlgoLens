import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Layers,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  Activity,
  Compass,
  GitCompare,
} from 'lucide-react';
import { slidingWindows } from '../algorithms/slidingWindow/catalogue.js';
import { STRING_INDEX } from '../algorithms/strings/stringIndex.js';
import { DS_INDEX } from '../algorithms/dataStructures/dsIndex.js';
import { CATEGORIES } from '../algorithms/registry.js';
import { getAvailableSortingEntries } from '../algorithms/sorting/sortingCatalogue.js';
import { getAvailableSearchingEntries } from '../algorithms/searching/searchingIndex.js';
import { getImplementedTwoPointerIndexEntries } from '../algorithms/twoPointers/twoPointerIndex.js';
import { getStoredProgress, getStoredActivity } from '../services/storageService.js';

export function OverviewPage() {
  const [progress, setProgress] = useState(getStoredProgress);
  const [recentActivity, setRecentActivity] = useState(getStoredActivity);

  useEffect(() => {
    setProgress(getStoredProgress());
    setRecentActivity(getStoredActivity());
  }, []);

  const completedCount = Object.values(progress.topics || {}).filter(
    (t) => t.status === 'completed'
  ).length;

  const availableSortingCount = getAvailableSortingEntries().length;
  const availableSearchingCount = getAvailableSearchingEntries().length;
  const availableTwoPointerCount = getImplementedTwoPointerIndexEntries().length;
  const availableStringsCount = STRING_INDEX.length;
  const availableDSCount = DS_INDEX.length;
  const totalAlgorithms =
    availableSortingCount + availableSearchingCount + availableTwoPointerCount + slidingWindows.length + availableStringsCount + availableDSCount;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#161B22] to-[#1C2128] dark:from-[#161B22] dark:to-[#1C2128] light:from-white light:to-[#F0F2F5] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] p-6 sm:p-10 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              Data Structures ({availableDSCount}) + Strings ({availableStringsCount}) + Sliding Windows ({slidingWindows.length}) + Two-Pointers ({availableTwoPointerCount}/14) + Searching ({availableSearchingCount}/20) + Sorting ({availableSortingCount}/25) = {totalAlgorithms} Entries
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Visualize. Understand. Implement.
          </h1>

          <p className="text-sm sm:text-base text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76] leading-relaxed">
            AlgoLens is an interactive educational platform designed to help computer science
            students master data structures and algorithms through deterministic step-by-step
            visualizations, readable multi-language source code, and rigorous complexity analysis.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/workspace/data-structures/explorer"
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/35 text-cyan-300 font-medium text-xs sm:text-sm transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Data Structures ({availableDSCount})</span>
            </Link>

            <Link
              to="/workspace/two-pointers/explorer"
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs sm:text-sm shadow-md transition-colors"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Two-Pointer Explorer ({availableTwoPointerCount})</span>
            </Link>

            <Link
              to="/workspace/searching/explorer"
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/35 text-emerald-300 font-medium text-xs sm:text-sm transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Searching Explorer ({availableSearchingCount})</span>
            </Link>

            <Link
              to="/workspace/sorting/explorer"
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/35 text-emerald-300 font-medium text-xs sm:text-sm transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Sorting Explorer ({availableSortingCount})</span>
            </Link>

            <Link
              to="/workspace/searching/compare"
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#E1E4E8] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] hover:border-indigo-500 text-xs sm:text-sm transition-colors"
            >
              <GitCompare className="w-4 h-4 text-cyan-400" />
              <span>Searching Compare Lab</span>
            </Link>

            <Link
              to="/roadmap"
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#E1E4E8] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] hover:border-indigo-500 text-xs sm:text-sm transition-colors"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>Learning Roadmap</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Progress & Development Phase Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Development Phase */}
        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#8B949E] text-xs font-semibold uppercase tracking-wider">
            <span>Current Milestone</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Phase 02.4 String Algorithms (v1.4.0)
          </div>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            {availableStringsCount} String, {slidingWindows.length} Sliding Window, {availableTwoPointerCount} Two-Pointer, {availableSearchingCount} Searching, and {availableSortingCount} Sorting algorithms ({totalAlgorithms} total) are implemented across C, C++, JavaScript, Python, and Java with synchronized visualizers and Labs.
          </p>
        </div>

        {/* Real Learning Progress */}
        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#8B949E] text-xs font-semibold uppercase tracking-wider">
            <span>Genuine Progress</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              {completedCount}
            </span>
            <span className="text-xs text-[#8B949E]">topics marked completed</span>
          </div>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            No artificial streaks or fabricated metrics. Progress is strictly stored locally and
            updated only through your authentic interaction.
          </p>
        </div>

        {/* Available Engine Workspaces */}
        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#8B949E] text-xs font-semibold uppercase tracking-wider">
            <span>Active Workspaces</span>
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {totalAlgorithms + 1} Available
          </div>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            {availableStringsCount} string, {slidingWindows.length} sliding-window, {availableTwoPointerCount} two-pointer, {availableSearchingCount} searching, {availableSortingCount} sorting visualizers, and the Array Engine harness.
          </p>
        </div>
      </div>

      {/* Quick Access to Available Visualization Workspaces */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
          <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Available Visualization Workspaces</span>
          </h2>
          <span className="text-xs text-emerald-400 font-mono">
            Strings ({availableStringsCount}/15) • Sliding Window ({slidingWindows.length}/15) • Two-Pointers ({availableTwoPointerCount}/14) • Searching ({availableSearchingCount}/20) • Sorting ({availableSortingCount}/25)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            to="/workspace/strings/explorer"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-emerald-500/40 hover:border-emerald-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 02.4 • All {availableStringsCount} String Algorithms</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-emerald-400 transition-colors">
                  String Algorithms Explorer
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Explore KMP, Rabin–Karp, Z-Algorithm, Boyer–Moore, Horspool, Finite Automaton, Manacher, LCP, and string properties.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-emerald-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/strings/compare"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-indigo-500/40 hover:border-indigo-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  <span>String Comparison Lab</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  String Comparison Laboratory
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Compare pattern-matching and palindrome algorithms side-by-side on identical inputs.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/two-pointers/explorer"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-emerald-500/40 hover:border-emerald-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 02.2 • All {availableTwoPointerCount} Two-Pointers</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-emerald-400 transition-colors">
                  Two-Pointer Curriculum Explorer
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Explore Opposite-Direction, Slow/Fast Compaction, Parallel Merge/Intersection, 3Sum/4Sum, Dutch National Flag, and Partitioning.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-emerald-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/two-pointers/compare"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-purple-500/40 hover:border-purple-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  <span>Two-Pointer Technique Lab</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-purple-400 transition-colors">
                  Two-Pointer Technique Laboratory
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Explore pointer invariants across all 14 techniques or benchmark shared-input cohorts side-by-side.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-purple-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/searching/explorer"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-emerald-500/40 hover:border-emerald-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 02.1 • All {availableSearchingCount} Searching</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-emerald-400 transition-colors">
                  Searching Algorithm Explorer
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Explore Linear, Sentinel, Binary, Jump, Interpolation, Exponential, Fibonacci, Ternary, Uniform, Meta, Galloping, Indexed, Bounds, Rotated, Nearly Sorted, and 2D Matrix Search.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-emerald-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/searching/compare"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-cyan-500/40 hover:border-cyan-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  <span>Searching Comparison Lab</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-cyan-400 transition-colors">
                  Searching Comparison Laboratory
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Compare up to 3 compatible searching algorithms side-by-side with probes, comparisons, boundary semantics, and synchronized playback.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-cyan-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/explorer"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-emerald-500/40 hover:border-emerald-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 01.COMPLETE • All {availableSortingCount}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-emerald-400 transition-colors">
                  Sorting Algorithm Explorer
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Filter and launch all 25 implemented sorting algorithms: TimSort, IntroSort, Radix, Counting, Bucket, Shell, Bitonic, Tree Sort, and classics.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-emerald-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/compare"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-indigo-500/40 hover:border-indigo-400 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  <span>Interactive Comparison Lab</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Side-by-Side Comparison Laboratory
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Benchmark any subset of the 25 sorting algorithms on identical inputs with exact comparison, swap, write, and synchronized playback views.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/heap-sort"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 01.5 Implemented</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Heap Sort &amp; Binary Heap
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Bottom-up max-heap construction, synchronized complete binary tree &amp; array view, shrinking heap boundary, and recursive heapify call stack.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/quick-sort-hoare"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 01.4.3: Quick Sort (Hoare Partition)</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Quick Sort (Hoare Partition)
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Bidirectional Hoare scan, stored first-element pivot, pointer crossing, boundary-inclusive recursion, and Lomuto comparison.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/quick-sort-lomuto"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 01.4.2 Implemented</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Quick Sort (Lomuto Partition)
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  In-place Lomuto partition invariant, last-element pivot, self-swap accounting, skewed vs balanced recursion trees, and call stack.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/merge-sort"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Phase 01.4.1 Implemented</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Merge Sort &amp; Recursion Tree
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Divide-and-conquer C reference, interactive recursion tree, live call stack, L/R buffers, and O(n log n) stability.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/insertion-sort"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  <span>Phase 01.3 Implemented</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Insertion Sort Algorithm &amp; Visualization
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Human-authored C reference, temporary key extraction, logical hole tracking, rightward shifts, and adaptive stability.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
          <Link
            to="/workspace/sorting/selection-sort"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                  <span>Phase 01.2 Implemented</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Selection Sort Algorithm & Visualization
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Human-written C reference, minimum/maximum candidate tracking, self-swap avoidance, and multi-language synchronization.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>

          <Link
            to="/workspace/sorting/bubble-sort"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                  <span>Phase 01.1 Implemented</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Bubble Sort Algorithm & Visualization
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Human-written C reference integration, step-by-step adjacent comparison, early termination optimization, and multi-language presentation.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>

          <Link
            to="/workspace/arrays"
            className="group block p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] hover:border-indigo-500/60 shadow-xs transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span>Available Harness</span>
                </div>
                <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] group-hover:text-indigo-400 transition-colors">
                  Array Operations Engine Demonstration
                </h3>
                <p className="text-xs text-[#8B949E] line-clamp-2">
                  Verify deterministic array step execution, comparison highlighting, value swapping,
                  playback speed alteration, and memory statistics.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[#8B949E] group-hover:text-indigo-400 transition-colors shrink-0 ml-3 mt-1" />
            </div>
          </Link>
        </div>
      </div>

      {/* Curriculum Topic-Wise Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
          <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Curriculum Categories</span>
          </h2>
          <Link to="/roadmap" className="text-xs text-indigo-400 hover:underline">
            View Full Roadmap →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.id}
              className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 shadow-xs space-y-3"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                {cat.name}
              </div>
              <div className="space-y-1.5">
                {cat.items.map((item) => (
                  <Link
                    key={item.id}
                    to={item.path}
                    className="flex items-center justify-between text-xs py-1 px-1.5 rounded hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] transition-colors"
                  >
                    <span className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                      {item.name}
                    </span>
                    {item.status === 'available' ? (
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1 rounded">
                        Available
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-[#8B949E]">
                        Planned
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Local Learning Activity */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#30363D] pb-2">
          <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Recent Local Learning Activity</span>
          </h2>
          <span className="text-xs text-[#8B949E]">Stored locally on your browser</span>
        </div>

        {recentActivity.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-center text-xs text-[#8B949E]">
            No recent activity recorded yet. Explore the{' '}
            <Link to="/workspace/arrays" className="text-indigo-400 underline">
              Array Engine Demonstration
            </Link>{' '}
            or review the curriculum roadmap to begin.
          </div>
        ) : (
          <div className="divide-y divide-[#30363D] rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] overflow-hidden">
            {recentActivity.map((act) => (
              <div
                key={`${act.id}-${act.timestamp}`}
                className="px-4 py-3 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                    {act.title}
                  </div>
                  <div className="text-[11px] text-[#8B949E]">{act.category}</div>
                </div>
                <div className="text-[11px] font-mono text-[#8B949E]">
                  {new Date(act.timestamp).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
