/**
 * @file loadingRegistry.js
 * Centralized contextual loading configuration and timing thresholds (P02.1 Option F).
 */

export const LOADING_TIMING = Object.freeze({
  SILENT_THRESHOLD_MS: 150,
  CONTEXTUAL_THRESHOLD_MS: 420,
});

export const LOADING_META = Object.freeze({
  'app-init': {
    label: 'Initializing AlgoLens',
    detail: 'Restoring your authenticated session...',
  },
  dashboard: {
    label: 'Loading Dashboard',
    detail: 'Preparing your personal learning overview...',
  },
  sorting: {
    label: 'Sorting Workspace',
    detail: 'Preparing sorting workspace...',
  },
  searching: {
    label: 'Searching Workspace',
    detail: 'Preparing search visualization...',
  },
  'two-pointers': {
    label: 'Two-Pointer Workspace',
    detail: 'Preparing pointer workspace...',
  },
  'sliding-window': {
    label: 'Sliding Window Workspace',
    detail: 'Preparing sliding-window visualization...',
  },
  strings: {
    label: 'String Algorithms Workspace',
    detail: 'Preparing string workspace...',
  },
  'data-structures': {
    label: 'Linked Structures Workspace',
    detail: 'Initializing linked structure...',
  },
  trees: {
    label: 'Tree Algorithms Workspace',
    detail: 'Preparing tree visualization...',
  },
  hashing: {
    label: 'Hashing Workspace',
    detail: 'Initializing hash structure...',
  },
  graphs: {
    label: 'Graph Algorithms Workspace',
    detail: 'Preparing graph workspace...',
  },
  advanced: {
    label: 'Advanced Paradigms Studio',
    detail: 'Preparing advanced algorithm environment...',
  },
  editor: {
    label: 'Source Code Viewer',
    detail: 'Loading source implementation...',
  },
  labs: {
    label: 'Comparison Laboratory',
    detail: 'Preparing parallel execution workspace...',
  },
  'hardware-lab': {
    label: 'Memory & Hardware Laboratory',
    detail: 'Initializing simulated memory cells & cache lines...',
  },
  practice: {
    label: 'Practice Arena',
    detail: 'Loading interactive challenges & mastery evidence...',
  },
  'systems-autocomplete': {
    label: 'Trie Autocomplete Lab',
    detail: 'Preparing prefix traversal & dictionary trie...',
  },
  'systems-pathfinding': {
    label: 'Route Planner Lab',
    detail: 'Initializing graph & grid pathfinding simulation...',
  },
  'systems-hashing': {
    label: 'Consistent Hashing Lab',
    detail: 'Computing distributed hash ring & virtual nodes...',
  },
  'systems-lru': {
    label: 'LRU Cache Lab',
    detail: 'Preparing hash map & doubly linked list recency...',
  },
  resources: {
    label: 'Learning Resources',
    detail: 'Preparing educational reference...',
  },
  'developer-studio': {
    label: 'Developer Studio',
    detail: 'Preparing code editor and local workspace...',
  },
  'race-arena': {
    label: 'Race Arena',
    detail: 'Preparing multi-algorithm benchmark...',
  },
  'stress-test': {
    label: 'Stress Testing',
    detail: 'Preparing deterministic stress-test suite...',
  },
  content: {
    label: 'Loading Page',
    detail: 'Preparing workspace view...',
  },
});

/**
 * Resolve contextual loader variant from an internal route pathname.
 * @param {string} pathname
 * @returns {keyof typeof LOADING_META}
 */
export function resolveLoadingVariant(pathname = '/') {
  const clean = String(pathname || '/').toLowerCase();

  if (clean === '/' || clean === '/dashboard') return 'dashboard';
  if (clean.startsWith('/practice')) return 'practice';
  if (clean.startsWith('/labs/autocomplete')) return 'systems-autocomplete';
  if (clean.startsWith('/labs/pathfinding')) return 'systems-pathfinding';
  if (clean.startsWith('/labs/consistent-hashing')) return 'systems-hashing';
  if (clean.startsWith('/labs/lru-cache')) return 'systems-lru';
  if (
    clean.startsWith('/labs/memory-layout') ||
    clean.startsWith('/labs/stack-heap') ||
    clean.startsWith('/labs/cpu-cache')
  ) {
    return 'hardware-lab';
  }
  if (clean === '/labs' || clean === '/compare' || clean.includes('/compare') || clean.includes('/laboratory')) {
    return 'labs';
  }
  if (clean.includes('/sorting')) return 'sorting';
  if (clean.includes('/searching')) return 'searching';
  if (clean.includes('/two-pointers')) return 'two-pointers';
  if (clean.includes('/sliding-window')) return 'sliding-window';
  if (clean.includes('/strings')) return 'strings';
  if (clean.includes('/data-structures')) return 'data-structures';
  if (clean.includes('/trees')) return 'trees';
  if (clean.includes('/hashing')) return 'hashing';
  if (clean.includes('/graphs')) return 'graphs';
  if (clean.includes('/advanced') || clean.includes('/recursion') || clean.includes('/backtracking') || clean.includes('/greedy') || clean.includes('/dp')) {
    return 'advanced';
  }
  if (clean.startsWith('/studio') || clean.startsWith('/code-studio')) return 'developer-studio';
  if (clean.startsWith('/race')) return 'race-arena';
  if (clean.startsWith('/stress-test')) return 'stress-test';
  if (clean.startsWith('/resources') || clean === '/roadmap' || clean === '/complexity') {
    return 'resources';
  }
  return 'content';
}
