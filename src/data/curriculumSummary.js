import {
  ArrowUpDown,
  Search,
  MoveHorizontal,
  PanelLeftOpen,
  Type,
  Database,
  GitFork,
  Hash,
  Share2,
  Cpu,
} from 'lucide-react';
import { CATEGORY_THEMES } from '../styles/categoryTheme.js';

/**
 * Authoritative lightweight curriculum inventory counts.
 * Verified against the full 184-entry registry in automated tests without
 * pulling heavy catalogue/lesson/adapter modules into the startup bundle.
 */
export const CURRICULUM_COUNTS = Object.freeze({
  sorting: 25,
  searching: 20,
  twoPointers: 14,
  slidingWindow: 15,
  strings: 15,
  dataStructures: 25,
  trees: 21,
  hashing: 4,
  graphs: 20,
  advanced: 25,
});

export function getCurriculumSummary() {
  const {
    sorting: sortingCount,
    searching: searchingCount,
    twoPointers: twoPointersCount,
    slidingWindow: slidingWindowCount,
    strings: stringsCount,
    dataStructures: dsCount,
    trees: treesCount,
    hashing: hashingCount,
    graphs: graphsCount,
    advanced: advancedCount,
  } = CURRICULUM_COUNTS;

  const totalCurriculumEntries =
    sortingCount +
    searchingCount +
    twoPointersCount +
    slidingWindowCount +
    stringsCount +
    dsCount +
    treesCount +
    hashingCount +
    graphsCount +
    advancedCount;

  const families = [
    {
      key: 'sorting',
      title: 'Sorting',
      count: sortingCount,
      shortDesc: 'Comparison, distribution, hybrid & sorting networks.',
      explorerPath: '/workspace/sorting/explorer',
      labPath: '/workspace/sorting/compare',
      icon: ArrowUpDown,
      theme: CATEGORY_THEMES.sorting,
      featured: true,
      quickLinks: [
        { label: 'Quick Sort (Hoare)', to: '/workspace/sorting/quick-sort-hoare' },
        { label: 'Merge Sort', to: '/workspace/sorting/merge-sort' },
        { label: 'TimSort', to: '/workspace/sorting/tim-sort' },
      ],
    },
    {
      key: 'graphs',
      title: 'Graphs',
      count: graphsCount,
      shortDesc: 'Traversals, shortest paths, MSTs, topological sort, SCCs & Union-Find.',
      explorerPath: '/workspace/graphs/explorer',
      labPath: '/workspace/graphs/compare',
      icon: Share2,
      theme: CATEGORY_THEMES.graphs,
      featured: true,
      quickLinks: [
        { label: 'BFS Traversal', to: '/workspace/graphs/graph-bfs' },
        { label: 'Dijkstra Shortest Path', to: '/workspace/graphs/dijkstra' },
        { label: 'Kruskal MST', to: '/workspace/graphs/kruskal' },
      ],
    },
    {
      key: 'searching',
      title: 'Searching',
      count: searchingCount,
      shortDesc: 'Linear, binary, interpolation, bounds & 2D matrix search.',
      explorerPath: '/workspace/searching/explorer',
      labPath: '/workspace/searching/compare',
      icon: Search,
      theme: CATEGORY_THEMES.searching,
      featured: false,
      quickLinks: [
        { label: 'Binary Search', to: '/workspace/searching/binary-search-iterative' },
        { label: 'Interpolation', to: '/workspace/searching/interpolation-search' },
      ],
    },
    {
      key: 'twoPointers',
      title: 'Two Pointers',
      count: twoPointersCount,
      shortDesc: 'Converging pairs, slow/fast compaction & Dutch National Flag.',
      explorerPath: '/workspace/two-pointers/explorer',
      labPath: '/workspace/two-pointers/compare',
      icon: MoveHorizontal,
      theme: CATEGORY_THEMES.twoPointers,
      featured: false,
      quickLinks: [
        { label: 'Pair Target Sum', to: '/workspace/two-pointers/pair-with-target-sum' },
        { label: 'Dutch Flag', to: '/workspace/two-pointers/dutch-national-flag' },
      ],
    },
    {
      key: 'slidingWindow',
      title: 'Sliding Window',
      count: slidingWindowCount,
      shortDesc: 'Fixed/variable windows, monotonic deques & frequency constraints.',
      explorerPath: '/workspace/sliding-window/explorer',
      labPath: '/workspace/sliding-window/compare',
      icon: PanelLeftOpen,
      theme: CATEGORY_THEMES.slidingWindow,
      featured: false,
      quickLinks: [
        { label: 'Window Max', to: '/workspace/sliding-window/sliding-window-maximum' },
        { label: 'Longest Unique', to: '/workspace/sliding-window/longest-substring-without-repeating' },
      ],
    },
    {
      key: 'strings',
      title: 'Strings',
      count: stringsCount,
      shortDesc: 'KMP, Z-Algorithm, Rabin–Karp, Boyer–Moore & Manacher.',
      explorerPath: '/workspace/strings/explorer',
      labPath: '/workspace/strings/compare',
      icon: Type,
      theme: CATEGORY_THEMES.strings,
      featured: false,
      quickLinks: [
        { label: 'KMP Matcher', to: '/workspace/strings/knuth-morris-pratt' },
        { label: 'Manacher', to: '/workspace/strings/manachers-algorithm' },
      ],
    },
    {
      key: 'dataStructures',
      title: 'Linked Structures',
      count: dsCount,
      shortDesc: 'Singly/doubly linked lists, stacks, queues, deques & Floyd cycle.',
      explorerPath: '/workspace/data-structures/explorer',
      labPath: '/workspace/data-structures/compare',
      icon: Database,
      theme: CATEGORY_THEMES.dataStructures,
      featured: false,
      quickLinks: [
        { label: 'Linked Lists', to: '/workspace/data-structures/explorer' },
        { label: 'Array Stack', to: '/workspace/data-structures/array-stack' },
      ],
    },
    {
      key: 'trees',
      title: 'Trees',
      count: treesCount,
      shortDesc: 'BST, AVL rotations, Red-Black, Heaps, Tries & Segment trees.',
      explorerPath: '/workspace/trees/explorer',
      labPath: '/workspace/trees/laboratory',
      icon: GitFork,
      theme: CATEGORY_THEMES.trees,
      featured: false,
      quickLinks: [
        { label: 'AVL Tree', to: '/workspace/trees/avl-tree-insertion' },
        { label: 'Binary Heap', to: '/workspace/trees/min-heap' },
      ],
    },
    {
      key: 'hashing',
      title: 'Hashing',
      count: hashingCount,
      shortDesc: 'Separate chaining, linear/quadratic probing & double hashing.',
      explorerPath: '/workspace/hashing/explorer',
      labPath: '/workspace/trees/laboratory',
      icon: Hash,
      theme: CATEGORY_THEMES.hashing,
      featured: false,
      quickLinks: [
        { label: 'Separate Chaining', to: '/workspace/hashing/hash-separate-chaining' },
        { label: 'Double Hashing', to: '/workspace/hashing/hash-double-hashing' },
      ],
    },
    {
      key: 'advanced',
      title: 'Advanced Algorithms',
      count: advancedCount,
      shortDesc: 'Recursion trees, backtracking pruning, greedy & DP tables.',
      explorerPath: '/workspace/advanced/explorer',
      labPath: '/workspace/advanced/compare',
      icon: Cpu,
      theme: CATEGORY_THEMES.advanced,
      featured: false,
      quickLinks: [
        { label: 'N-Queens', to: '/workspace/advanced/n-queens' },
        { label: '0/1 Knapsack', to: '/workspace/advanced/zero-one-knapsack' },
      ],
    },
  ];

  const laboratories = [
    {
      id: 'sorting-lab',
      title: 'Sorting Comparison Lab',
      categoryKey: 'sorting',
      count: sortingCount,
      path: '/workspace/sorting/compare',
      description: 'Benchmark multiple sorting engines on identical arrays with exact comparison, swap, and write telemetry.',
      capabilities: 'Side-by-side • Sync playback',
    },
    {
      id: 'searching-lab',
      title: 'Searching Comparison Lab',
      categoryKey: 'searching',
      count: searchingCount,
      path: '/workspace/searching/compare',
      description: 'Compare up to 3 searching algorithms simultaneously with probe counters and search-range boundaries.',
      capabilities: 'Up to 3 engines • Boundary view',
    },
    {
      id: 'two-pointer-lab',
      title: 'Two-Pointer Technique Lab',
      categoryKey: 'twoPointers',
      count: twoPointersCount,
      path: '/workspace/two-pointers/compare',
      description: 'Inspect converging, compaction, and partitioning pointer invariants on shared input cohorts.',
      capabilities: 'Invariant matrix • Benchmark',
    },
    {
      id: 'sliding-window-lab',
      title: 'Sliding Window Lab',
      categoryKey: 'slidingWindow',
      count: slidingWindowCount,
      path: '/workspace/sliding-window/compare',
      description: 'Compare fixed and variable window strategies across numeric arrays and substring problems.',
      capabilities: 'Window span • Frequency/deque',
    },
    {
      id: 'string-lab',
      title: 'String Pattern Lab',
      categoryKey: 'strings',
      count: stringsCount,
      path: '/workspace/strings/compare',
      description: 'Benchmark KMP, Z-Algorithm, Rabin–Karp, Boyer–Moore, and Horspool on identical text & pattern inputs.',
      capabilities: 'Shift telemetry • Match tables',
    },
    {
      id: 'ds-lab',
      title: 'Data Structures Lab',
      categoryKey: 'dataStructures',
      count: dsCount,
      path: '/workspace/data-structures/compare',
      description: 'Compare structural operations and pointer mutations across linear data structure implementations.',
      capabilities: 'Pointer steps • Memory layout',
    },
    {
      id: 'tree-hash-lab',
      title: 'Trees & Hashing Lab',
      categoryKey: 'trees',
      count: treesCount + hashingCount,
      path: '/workspace/trees/laboratory',
      description: 'Contrast tree balance height, rotation cost, and hash collision probe lengths interactively.',
      capabilities: 'Rotations • Probe distribution',
    },
    {
      id: 'graph-lab',
      title: 'Graph Algorithms Lab',
      categoryKey: 'graphs',
      count: graphsCount,
      path: '/workspace/graphs/compare',
      description: 'Compare traversal order, relaxation steps, and spanning tree edge selection on shared graph topologies.',
      capabilities: 'Weighted/unweighted • Trace compare',
    },
    {
      id: 'advanced-lab',
      title: 'Advanced Paradigms Lab',
      categoryKey: 'advanced',
      count: advancedCount,
      path: '/workspace/advanced/compare',
      description: 'Compare recursive call growth against memoization and bottom-up DP state transitions.',
      capabilities: 'Call tree vs DP table',
    },
  ];

  return {
    totalCurriculumEntries,
    demoWorkspaceCount: 1,
    totalActiveWorkspaces: totalCurriculumEntries + 1,
    totalNativeSources: totalCurriculumEntries * 5,
    standaloneLibraries: 5,
    wasmPilots: 10,
    families,
    laboratories,
  };
}
