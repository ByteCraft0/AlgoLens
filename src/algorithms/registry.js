import { slidingWindows } from './slidingWindow/catalogue.js';
import { STRING_INDEX } from './strings/stringIndex.js';
import { DS_INDEX } from './dataStructures/dsIndex.js';
import { TREE_HASH_INDEX } from './trees/treeIndex.js';
import { GRAPH_INDEX } from './graphs/graphIndex.js';
import { ADVANCED_INDEX } from './advanced/advancedIndex.js';
/**
 * @file registry.js
 * Central Algorithm & Data Structure Registry for AlgoLens.
 * Clearly separates available implemented adapters from planned educational modules.
 */

import {
  ADAPTER_REGISTRY,
  getAdapterById,
  getAvailableAdapters,
  loadAdapterById,
} from './adapterLoader.js';
import {
  SORTING_CATALOGUE,
  SortingImplementationStatus,
} from './sorting/sortingCatalogue.js';
import {
  SEARCHING_INDEX,
  SearchingImplementationStatus,
} from './searching/searchingIndex.js';
import {
  TWO_POINTER_INDEX,
  TwoPointerImplementationStatus,
} from './twoPointers/twoPointerIndex.js';

/**
 * Module Status
 * @readonly
 * @enum {string}
 */
export const ModuleStatus = {
  AVAILABLE: 'available',
  PLANNED: 'planned',
  IN_PROGRESS: 'in_progress',
};

/**
 * Topic registry definitions.
 */
export const CATEGORIES = [
  {
    id: 'fundamentals',
    name: 'Fundamentals',
    icon: 'Layers',
    items: [
      {
        id: 'arrays',
        name: 'Arrays',
        path: '/workspace/arrays',
        status: ModuleStatus.AVAILABLE,
        adapterId: 'array-engine-demo',
        description: 'Fixed-size sequential memory structures, random access O(1), and visual operations.',
        availableAlgorithms: ['array-engine-demo'],
        plannedAlgorithms: ['Prefix Sums'],
      },
      {
        id: 'sliding-window',
        name: 'Sliding Window',
        path: '/workspace/sliding-window/explorer',
        status: ModuleStatus.AVAILABLE,
        description: 'Rolling sums, candidate deques, frequency tables and constrained substrings.',
        availableAlgorithms: slidingWindows.map(entry => entry.id),
        plannedAlgorithms: [],
      },
      {
        id: 'two-pointers',
        name: 'Two Pointers',
        path: '/workspace/two-pointers/explorer',
        status: ModuleStatus.AVAILABLE,
        adapterId: 'pair-with-target-sum',
        description:
          'Opposite-direction convergence, slow/fast compaction, parallel array scans, multi-pointer sum reductions, and partitioning.',
        availableAlgorithms: TWO_POINTER_INDEX.map((entry) => entry.id),
        plannedAlgorithms: [],
      },
      {
        id: 'strings',
        name: 'Strings',
        path: '/workspace/strings/explorer',
        status: ModuleStatus.AVAILABLE,
        adapterId: 'knuth-morris-pratt',
        description: 'Exact pattern matching, prefix/Z tables, rolling hashes, shift heuristics, finite automata, palindromes, and string transformations.',
        availableAlgorithms: STRING_INDEX.map((entry) => entry.id),
        plannedAlgorithms: [],
      },
      {
        id: 'searching',
        name: 'Searching',
        path: '/workspace/searching/explorer',
        status: ModuleStatus.AVAILABLE,
        adapterId: 'linear-search',
        description: 'Sequential, binary, range/distribution, specialized binary, duplicate-boundary, modified-array, and 2D matrix searching.',
        availableAlgorithms: SEARCHING_INDEX.map((entry) => entry.id),
        plannedAlgorithms: [],
      },
        {
          id: 'sorting',
          name: 'Sorting',
          path: '/workspace/sorting',
          status: ModuleStatus.AVAILABLE,
          adapterId: 'bubble-sort',
          description: 'Comparison-based, non-comparison-based, distribution, hybrid, and sorting network algorithms.',
          availableAlgorithms: SORTING_CATALOGUE.map((entry) => entry.id),
          plannedAlgorithms: [],
        },
    ],
  },
  {
    id: 'linear',
    name: 'Linear Data Structures',
    icon: 'ListOrdered',
    items: [
      {
        id: 'linked-lists',
        name: 'Linked Lists',
        path: '/workspace/data-structures/explorer',
        status: ModuleStatus.AVAILABLE,
        description: 'Node-pointer based sequential structures: Singly, Doubly, Circular Linked Lists, Reversal, and Floyd Cycle Detection.',
        availableAlgorithms: DS_INDEX.filter((e) => e.group === 'linked-lists').map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'stacks',
        name: 'Stacks',
        path: '/workspace/data-structures/array-stack',
        status: ModuleStatus.AVAILABLE,
        description: 'LIFO (Last In First Out) structures, Array & Linked Stacks, Balanced Parentheses, and Postfix Evaluation.',
        availableAlgorithms: DS_INDEX.filter((e) => e.group === 'stacks').map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'queues',
        name: 'Queues & Deques',
        path: '/workspace/data-structures/array-queue',
        status: ModuleStatus.AVAILABLE,
        description: 'FIFO (First In First Out) buffers, linear/circular/linked queues, two-stack queue, and array/linked deques.',
        availableAlgorithms: DS_INDEX.filter((e) => e.group === 'queues').map((e) => e.id),
        plannedAlgorithms: [],
      },
    ],
  },
  {
    id: 'non-linear',
    name: 'Non-Linear Data Structures',
    icon: 'GitFork',
    items: [
      {
        id: 'trees',
        name: 'Trees',
        path: '/workspace/trees/explorer',
        status: ModuleStatus.AVAILABLE,
        description: 'Binary trees, BSTs, AVL rotations, Red-Black trees, Heaps, Tries, Segment & Fenwick trees.',
        availableAlgorithms: TREE_HASH_INDEX.filter((e) => e.group === 'trees').map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'graphs',
        name: 'Graphs',
        path: '/workspace/graphs/explorer',
        status: ModuleStatus.AVAILABLE,
        description: 'Traversals, connectivity, cycles, topological ordering, shortest paths, MSTs, SCCs, bridges, and Union-Find.',
        availableAlgorithms: GRAPH_INDEX.map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'hashing',
        name: 'Hashing',
        path: '/workspace/hashing/hash-separate-chaining',
        status: ModuleStatus.AVAILABLE,
        description: 'Hash functions, load factor distribution, separate chaining, linear/quadratic probing, and double hashing.',
        availableAlgorithms: TREE_HASH_INDEX.filter((e) => e.group === 'hashing').map((e) => e.id),
        plannedAlgorithms: [],
      },
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced Algorithms',
    icon: 'Cpu',
    items: [
      {
        id: 'recursion',
        name: 'Recursion',
        path: '/workspace/advanced/fibonacci-recursion',
        status: ModuleStatus.AVAILABLE,
        description: 'Base cases, recursive transitions, call stack frames, and tree branches.',
        availableAlgorithms: ADVANCED_INDEX.filter((e) => e.group === 'recursion').map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'backtracking',
        name: 'Backtracking',
        path: '/workspace/advanced/n-queens',
        status: ModuleStatus.AVAILABLE,
        description: 'Systematic state-space tree traversal, constraint checking, and pruning.',
        availableAlgorithms: ADVANCED_INDEX.filter((e) => e.group === 'backtracking').map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'greedy',
        name: 'Greedy Algorithms',
        path: '/workspace/advanced/activity-selection',
        status: ModuleStatus.AVAILABLE,
        description: 'Locally optimal choices aiming for global optimums.',
        availableAlgorithms: ADVANCED_INDEX.filter((e) => e.group === 'greedy').map((e) => e.id),
        plannedAlgorithms: [],
      },
      {
        id: 'dp',
        name: 'Dynamic Programming',
        path: '/workspace/advanced/fibonacci-dp',
        status: ModuleStatus.AVAILABLE,
        description: 'Overlapping subproblems, optimal substructure, memoization, and tabulation tables.',
        availableAlgorithms: ADVANCED_INDEX.filter((e) => e.group === 'dp').map((e) => e.id),
        plannedAlgorithms: [],
      },
    ],
  },
];

export {
  ADAPTER_REGISTRY,
  getAdapterById,
  getAvailableAdapters,
  loadAdapterById,
};

const SEARCH_ALIASES = {
  'knuth-morris-pratt': ['kmp', 'prefix function', 'lps'],
  'longest-common-subsequence': ['lcs'],
  'longest-increasing-subsequence': ['lis'],
  'disjoint-set-union': ['dsu', 'union find', 'union-find'],
  'graph-bfs': ['bfs', 'breadth first search'],
  'graph-dfs': ['dfs', 'depth first search'],
  'quick-sort-hoare': ['hoare', 'quicksort'],
  'quick-sort-lomuto': ['lomuto', 'quicksort'],
  'edit-distance': ['levenshtein'],
  'zero-one-knapsack': ['0/1 knapsack', 'knapsack'],
  'floyd-cycle-detection': ['tortoise and hare', 'cycle'],
  'dutch-national-flag': ['sort colors', '3-way partition'],
  'run-length-encoding': ['rle', 'compression'],
  'red-black-tree-insertion': ['rb tree', 'rbt'],
  'avl-tree-insertion': ['avl', 'rotation'],
  'hash-linear-probing': ['open addressing', 'linear probing'],
  'topological-sort-kahn': ['kahn', 'dag', 'indegree'],
  'manachers-algorithm': ['manacher', 'palindrome'],
};

/**
 * Global search across all 184 algorithms, aliases, explorers, laboratories, and resources.
 * @param {string} query
 */
export function searchRegistry(query) {
  if (!query || typeof query !== 'string') return [];
  const q = query.toLowerCase().trim();

  const results = [];

  // Match individual available algorithms directly
  for (const adapter of Object.values(ADAPTER_REGISTRY)) {
    if (adapter.isDemonstration) continue;
    const matchName = adapter.name.toLowerCase().includes(q);
    const matchDesc = adapter.description.toLowerCase().includes(q);
    const matchCategory = adapter.category.toLowerCase().includes(q);
    const aliases = SEARCH_ALIASES[adapter.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));

    if (matchName || matchDesc || matchCategory || matchAlias) {
      results.push({
        id: adapter.id,
        name: adapter.name,
        path: `/workspace/sorting/${adapter.id}`,
        categoryName: `${adapter.category} Algorithms`,
        status: ModuleStatus.AVAILABLE,
        description: adapter.description,
      });
    }
  }

  // Match all 25 implemented sorting algorithms from unified sorting catalogue
  for (const entry of SORTING_CATALOGUE) {
    if (results.some((r) => r.id === entry.id)) continue;
    const matchName = entry.name.toLowerCase().includes(q);
    const matchDesc = entry.description.toLowerCase().includes(q);
    const matchTags = entry.categoryTags.some((tag) => tag.toLowerCase().includes(q));
    const matchCategory = entry.primaryCategory.toLowerCase().includes(q);
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));

    if (matchName || matchDesc || matchTags || matchCategory || matchAlias) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/sorting/${entry.slug}`,
        categoryName: `Sorting • ${entry.primaryCategory}`,
        status:
          entry.status === SortingImplementationStatus.AVAILABLE
            ? ModuleStatus.AVAILABLE
            : ModuleStatus.PLANNED,
        description: entry.description,
        categoryTags: entry.categoryTags,
      });
    }
  }

  // Match all 20 implemented searching algorithms from lightweight searching index
  for (const entry of SEARCHING_INDEX) {
    if (results.some((r) => r.id === entry.id)) continue;
    const matchName = entry.name.toLowerCase().includes(q);
    const matchDesc = entry.description.toLowerCase().includes(q);
    const matchTags = entry.categoryTags.some((tag) => tag.toLowerCase().includes(q));
    const matchCategory = entry.primaryCategory.toLowerCase().includes(q);

    if (matchName || matchDesc || matchTags || matchCategory) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/searching/${entry.slug}`,
        categoryName: `Searching • ${entry.primaryCategory}`,
        status:
          entry.status === SearchingImplementationStatus.AVAILABLE
            ? ModuleStatus.AVAILABLE
            : ModuleStatus.PLANNED,
        description: entry.description,
        categoryTags: entry.categoryTags,
      });
    }
  }

  // Match all 14 implemented Two-Pointer algorithms from lightweight index
  for (const entry of TWO_POINTER_INDEX) {
    if (results.some((r) => r.id === entry.id)) continue;
    const matchName = entry.name.toLowerCase().includes(q);
    const matchDesc = entry.description.toLowerCase().includes(q);
    const matchTags = entry.categoryTags.some((tag) => tag.toLowerCase().includes(q));
    const matchCategory = entry.primaryCategory.toLowerCase().includes(q);
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));

    if (matchName || matchDesc || matchTags || matchCategory || matchAlias) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/two-pointers/${entry.slug}`,
        categoryName: `Two-Pointers • ${entry.primaryCategory}`,
        status:
          entry.status === TwoPointerImplementationStatus.AVAILABLE
            ? ModuleStatus.AVAILABLE
            : ModuleStatus.PLANNED,
        description: entry.description,
        categoryTags: entry.categoryTags,
      });
    }
  }

  // Also match all interactive Explorer & Comparison Lab views
  for (const tool of [
    {
      id: 'library-hub',
      name: 'Algorithm Library (All 184)',
      path: '/library',
      categoryName: 'Navigation',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse all 10 curriculum categories and search every implemented algorithm.',
    },
    {
      id: 'labs-hub',
      name: 'Comparison Laboratories Hub (All 9)',
      path: '/labs',
      categoryName: 'Laboratories',
      status: ModuleStatus.AVAILABLE,
      description: 'Launch side-by-side comparison laboratories across all curriculum families.',
    },
    {
      id: 'arrays-demo',
      name: 'Array Engine Demonstration',
      path: '/workspace/arrays',
      categoryName: 'Fundamentals',
      status: ModuleStatus.AVAILABLE,
      description: 'Interactive deterministic array execution harness demonstrating frames, comparisons, and swaps.',
    },
    {
      id: 'sorting-explorer',
      name: 'Sorting Algorithm Explorer (All 25)',
      path: '/workspace/sorting/explorer',
      categoryName: 'Sorting Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Search, filter by taxonomy tags, stability, memory, and launch all 25 sorting algorithms.',
    },
    {
      id: 'sorting-compare',
      name: 'Sorting Comparison Laboratory',
      path: '/workspace/sorting/compare',
      categoryName: 'Sorting Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare sorting algorithms side-by-side on identical inputs, counts, and stability.',
    },
    {
      id: 'searching-explorer',
      name: 'Searching Algorithm Explorer (All 20)',
      path: '/workspace/searching/explorer',
      categoryName: 'Searching Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse, filter, and launch all 20 searching algorithms and variants.',
    },
    {
      id: 'searching-compare',
      name: 'Searching Comparison Laboratory',
      path: '/workspace/searching/compare',
      categoryName: 'Searching Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare up to 3 compatible searching algorithms side-by-side on shared array and target.',
    },
    {
      id: 'two-pointer-explorer',
      name: 'Two-Pointer Curriculum Explorer (All 14)',
      path: '/workspace/two-pointers/explorer',
      categoryName: 'Two-Pointer Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse and filter all 14 Two-Pointer algorithms across 5 pattern families.',
    },
    {
      id: 'two-pointer-compare',
      name: 'Two-Pointer Technique Laboratory',
      path: '/workspace/two-pointers/compare',
      categoryName: 'Two-Pointer Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Explore Two-Pointer invariants or execute compatible cohorts side-by-side.',
    },
    {
      id: 'sliding-window-explorer',
      name: 'Sliding Window Explorer (All 15)',
      path: '/workspace/sliding-window/explorer',
      categoryName: 'Sliding Window Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse and launch all 15 fixed and variable sliding-window algorithms.',
    },
    {
      id: 'sliding-window-compare',
      name: 'Sliding Window Technique Laboratory',
      path: '/workspace/sliding-window/compare',
      categoryName: 'Sliding Window Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare sliding-window strategies and candidate deque invariants side-by-side.',
    },
    {
      id: 'string-explorer',
      name: 'String Algorithms Explorer (All 15)',
      path: '/workspace/strings/explorer',
      categoryName: 'String Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Search and filter all 15 string matching, palindrome, and transformation algorithms.',
    },
    {
      id: 'string-compare',
      name: 'String Comparison Laboratory',
      path: '/workspace/strings/compare',
      categoryName: 'String Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare pattern-matching or palindrome algorithms side-by-side on shared inputs.',
    },
    {
      id: 'ds-explorer',
      name: 'Linked Structures Explorer (All 25)',
      path: '/workspace/data-structures/explorer',
      categoryName: 'Data Structures Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse linked lists, stacks, queues, deques, and Floyd cycle detection.',
    },
    {
      id: 'ds-compare',
      name: 'Data Structures Comparison Laboratory',
      path: '/workspace/data-structures/compare',
      categoryName: 'Data Structures Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare array-backed vs linked linear data structures on equivalent operations.',
    },
    {
      id: 'trees-explorer',
      name: 'Trees & Hashing Explorer (All 25)',
      path: '/workspace/trees/explorer',
      categoryName: 'Trees & Hashing Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse binary trees, BST, AVL, Red-Black, Heaps, Tries, Segment/Fenwick trees, and Hashing.',
    },
    {
      id: 'trees-lab',
      name: 'Trees & Hashing Comparison Laboratory',
      path: '/workspace/trees/laboratory',
      categoryName: 'Trees & Hashing Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare tree traversals, BST vs AVL vs Red-Black height, and hash probing strategies.',
    },
    {
      id: 'graphs-explorer',
      name: 'Graph Algorithms Explorer (All 20)',
      path: '/workspace/graphs/explorer',
      categoryName: 'Graph Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse traversals, shortest paths, MSTs, topological sorting, SCCs, and DSU.',
    },
    {
      id: 'graphs-compare',
      name: 'Graph Comparison Laboratory',
      path: '/workspace/graphs/compare',
      categoryName: 'Graph Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare two graph algorithms side-by-side on shared graph topologies.',
    },
    {
      id: 'advanced-explorer',
      name: 'Advanced Algorithms Explorer (All 25)',
      path: '/workspace/advanced/explorer',
      categoryName: 'Advanced Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Browse Recursion, Backtracking, Greedy, and Dynamic Programming studios.',
    },
    {
      id: 'advanced-compare',
      name: 'Advanced Paradigms Laboratory',
      path: '/workspace/advanced/compare',
      categoryName: 'Advanced Tools',
      status: ModuleStatus.AVAILABLE,
      description: 'Compare Recursion vs Memoization vs Tabulation, LCS vs Edit Distance, and Knapsack.',
    },
  ]) {
    if (
      tool.name.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.categoryName.toLowerCase().includes(q)
    ) {
      results.push(tool);
    }
  }

  for (const cat of CATEGORIES) {
    for (const item of cat.items) {
      const matchName = item.name.toLowerCase().includes(q);
      const matchDesc = item.description.toLowerCase().includes(q);
      const matchAvailable = (item.availableAlgorithms || []).some((alg) => {
        const adapter = ADAPTER_REGISTRY[alg];
        const algName = adapter ? adapter.name : alg;
        return alg.toLowerCase().includes(q) || algName.toLowerCase().includes(q);
      });
      const matchPlanned = (item.plannedAlgorithms || []).some((alg) => alg.toLowerCase().includes(q));

      if (matchName || matchDesc || matchAvailable || matchPlanned) {
        if (!results.some((r) => r.path === item.path)) {
          results.push({
            ...item,
            categoryName: cat.name,
          });
        }
      }
    }
  }

  for (const entry of slidingWindows) {
    if ((entry.name + ' ' + entry.technique).toLowerCase().includes(q)) {
      results.push({
        ...entry,
        path: '/workspace/sliding-window/' + entry.id,
        categoryName: 'Sliding Window',
        status: ModuleStatus.AVAILABLE,
      });
    }
  }

  for (const entry of STRING_INDEX) {
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));
    if (
      entry.name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      entry.technique.toLowerCase().includes(q) ||
      matchAlias
    ) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/strings/${entry.slug}`,
        categoryName: `Strings • ${entry.category}`,
        status: ModuleStatus.AVAILABLE,
        description: entry.description,
      });
    }
  }

  for (const entry of DS_INDEX) {
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));
    if (
      entry.name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      matchAlias
    ) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/data-structures/${entry.slug}`,
        categoryName: `Data Structures • ${entry.category}`,
        status: ModuleStatus.AVAILABLE,
        description: entry.description,
      });
    }
  }

  for (const entry of TREE_HASH_INDEX) {
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));
    if (
      entry.name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      matchAlias
    ) {
      const base = entry.group === 'hashing' ? '/workspace/hashing' : '/workspace/trees';
      results.push({
        id: entry.id,
        name: entry.name,
        path: `${base}/${entry.slug}`,
        categoryName: `${entry.group === 'hashing' ? 'Hashing' : 'Trees'} • ${entry.category}`,
        status: ModuleStatus.AVAILABLE,
        description: entry.description,
      });
    }
  }

  // Match all 20 implemented Graph algorithms from lightweight index
  for (const entry of GRAPH_INDEX) {
    if (results.some((r) => r.id === entry.id)) continue;
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));
    if (
      entry.name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      matchAlias
    ) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/graphs/${entry.slug}`,
        categoryName: `Graphs • ${entry.category}`,
        status: ModuleStatus.AVAILABLE,
        description: entry.description,
      });
    }
  }

  // Match all 25 implemented Advanced algorithms from lightweight index
  for (const entry of ADVANCED_INDEX) {
    if (results.some((r) => r.id === entry.id)) continue;
    const aliases = SEARCH_ALIASES[entry.id] || [];
    const matchAlias = aliases.some((a) => a.includes(q));
    if (
      entry.name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      matchAlias
    ) {
      results.push({
        id: entry.id,
        name: entry.name,
        path: `/workspace/advanced/${entry.slug}`,
        categoryName: `Advanced • ${entry.category}`,
        status: ModuleStatus.AVAILABLE,
        description: entry.description,
      });
    }
  }

  // Also match static resources
  const resources = [
    {
      id: 'roadmap',
      name: 'Learning Roadmap',
      path: '/roadmap',
      categoryName: 'Resources',
      status: ModuleStatus.AVAILABLE,
      description: 'Structured computer science curriculum roadmap and progress tracker.',
    },
    {
      id: 'progress',
      name: 'My Progress & Activity',
      path: '/progress',
      categoryName: 'Resources',
      status: ModuleStatus.AVAILABLE,
      description: 'Personal completed milestones, daily activity heatmap, and local session log.',
    },
    {
      id: 'complexity',
      name: 'Complexity Reference',
      path: '/complexity',
      categoryName: 'Resources',
      status: ModuleStatus.AVAILABLE,
      description: 'Interactive Big O, Big Omega, Big Theta asymptotic growth reference.',
    },
    {
      id: 'about',
      name: 'About AlgoLens',
      path: '/about',
      categoryName: 'Resources',
      status: ModuleStatus.AVAILABLE,
      description: 'Project mission, curriculum inventory, standalone libraries, and architecture.',
    },
  ];

  for (const res of resources) {
    if (res.name.toLowerCase().includes(q) || res.description.toLowerCase().includes(q)) {
      results.push(res);
    }
  }

  return results;
}

export {
  SOURCE_LANGUAGES,
  SUPPORTED_SOURCE_LANGUAGE_IDS,
  REGISTERED_SOURCE_ALGORITHM_IDS,
  SOURCE_REGISTRY,
  getSourceEntry,
  getAlgorithmSourceEntries,
  getAllSourceEntries,
  loadNativeSource,
  getSourceRegistrySummary,
} from './sourceRegistry.js';
