/**
 * @file questionBankLoader.js
 * Lazy-loading registry for category-split P04 concept banks, debugging exercises,
 * complexity challenges, prediction challenges, and P05 systems-lab challenges.
 * Ensures zero heavy question banks are bundled into the initial startup chunk.
 */

const CATEGORY_LOADERS = {
  sorting: () => import('./banks/concept/sorting.js').then((m) => m.SORTING_CONCEPT_QUESTIONS),
  searching: () => import('./banks/concept/searching.js').then((m) => m.SEARCHING_CONCEPT_QUESTIONS),
  twoPointers: () => import('./banks/concept/twoPointers.js').then((m) => m.TWO_POINTER_CONCEPT_QUESTIONS),
  slidingWindow: () => import('./banks/concept/slidingWindow.js').then((m) => m.SLIDING_WINDOW_CONCEPT_QUESTIONS),
  strings: () => import('./banks/concept/strings.js').then((m) => m.STRINGS_CONCEPT_QUESTIONS),
  dataStructures: () => import('./banks/concept/dataStructures.js').then((m) => m.DATA_STRUCTURES_CONCEPT_QUESTIONS),
  trees: () => import('./banks/concept/trees.js').then((m) => m.TREES_CONCEPT_QUESTIONS),
  hashing: () => import('./banks/concept/hashing.js').then((m) => m.HASHING_CONCEPT_QUESTIONS),
  graphs: () => import('./banks/concept/graphs.js').then((m) => m.GRAPHS_CONCEPT_QUESTIONS),
  advanced: () => import('./banks/concept/advanced.js').then((m) => m.ADVANCED_CONCEPT_QUESTIONS),
  systems: () => import('./banks/systemsLabBank.js').then((m) => m.SYSTEMS_LAB_CHALLENGES),
  experiments: () => import('./banks/raceStressBank.js').then((m) => m.RACE_STRESS_CHALLENGES),
};

const bankCache = new Map();

export const CURRICULUM_CATEGORY_KEYS = Object.freeze([
  'sorting',
  'searching',
  'twoPointers',
  'slidingWindow',
  'strings',
  'dataStructures',
  'trees',
  'hashing',
  'graphs',
  'advanced',
]);

/**
 * Lazy-load concept questions for a single category (cached).
 * @param {string} categoryKey
 * @returns {Promise<Array<object>>}
 */
export async function loadConceptBankByCategory(categoryKey) {
  if (!CATEGORY_LOADERS[categoryKey]) return [];
  if (bankCache.has(categoryKey)) return bankCache.get(categoryKey);
  const loaded = await CATEGORY_LOADERS[categoryKey]();
  bankCache.set(categoryKey, loaded);
  return loaded;
}

/**
 * Lazy-load debugging challenges (cached).
 */
export async function loadDebuggingBank() {
  if (bankCache.has('__debugging__')) return bankCache.get('__debugging__');
  const loaded = await import('./banks/debuggingBank.js').then((m) => m.DEBUGGING_CHALLENGES);
  bankCache.set('__debugging__', loaded);
  return loaded;
}

/**
 * Lazy-load complexity challenges (cached).
 */
export async function loadComplexityBank() {
  if (bankCache.has('__complexity__')) return bankCache.get('__complexity__');
  const loaded = await import('./banks/complexityBank.js').then((m) => m.COMPLEXITY_CHALLENGES);
  bankCache.set('__complexity__', loaded);
  return loaded;
}

/**
 * Lazy-load curated prediction challenges (cached).
 */
export async function loadPredictionBank() {
  if (bankCache.has('__prediction__')) return bankCache.get('__prediction__');
  const loaded = await import('./predictionEngine.js').then((m) => m.getCuratedPredictionChallenges());
  bankCache.set('__prediction__', loaded);
  return loaded;
}

/**
 * Lazy-load P07.12.2 curriculum expansion challenges (cached).
 */
export async function loadCurriculumExpansionBank() {
  if (bankCache.has('__expansion__')) return bankCache.get('__expansion__');
  const loaded = await import('./banks/curriculumExpansionBank.js').then(
    (m) => m.CURRICULUM_EXPANSION_CHALLENGES
  );
  bankCache.set('__expansion__', loaded);
  return loaded;
}

/**
 * Lazy-load systems-lab challenges (cached).
 */
export async function loadSystemsLabBank() {
  return loadConceptBankByCategory('systems');
}

/**
 * Lazy-load P06 Race & Stress-Test Arena challenges (cached).
 */
export async function loadRaceStressBank() {
  return loadConceptBankByCategory('experiments');
}

/**
 * Load challenges filtered by category, type, or algorithmId without eagerly loading unneeded banks.
 */
export async function loadChallengesForFilter({
  categoryKey = 'all',
  challengeType = 'all',
  algorithmId = null,
} = {}) {
  const tasks = [];

  if (challengeType === 'all' || challengeType === 'concept') {
    if (categoryKey === 'all') {
      for (const key of CURRICULUM_CATEGORY_KEYS) {
        tasks.push(loadConceptBankByCategory(key));
      }
      tasks.push(loadSystemsLabBank());
      tasks.push(loadRaceStressBank());
    } else if (CATEGORY_LOADERS[categoryKey]) {
      tasks.push(loadConceptBankByCategory(categoryKey));
    }
  }

  if (challengeType === 'all' || challengeType === 'debugging') {
    tasks.push(loadDebuggingBank());
  }
  if (challengeType === 'all' || challengeType === 'complexity') {
    tasks.push(loadComplexityBank());
  }
  if (challengeType === 'all' || challengeType === 'concept' || challengeType === 'complexity') {
    tasks.push(loadCurriculumExpansionBank());
  }
  if (challengeType === 'all' || challengeType === 'prediction') {
    tasks.push(loadPredictionBank());
  }

  // Systems labs and P06 experiments also include non-concept types
  if (categoryKey === 'systems' && challengeType !== 'concept') {
    tasks.push(loadSystemsLabBank());
  }
  if (categoryKey === 'experiments' && challengeType !== 'concept') {
    tasks.push(loadRaceStressBank());
  }

  const groups = await Promise.all(tasks);
  const seen = new Set();
  const merged = [];

  for (const list of groups) {
    for (const item of list) {
      if (!item || seen.has(item.id)) continue;
      if (categoryKey !== 'all' && item.categoryKey !== categoryKey) continue;
      if (challengeType !== 'all' && item.type !== challengeType) continue;
      if (algorithmId && item.algorithmId !== algorithmId) continue;
      seen.add(item.id);
      merged.push(item);
    }
  }

  return merged;
}
