/**
 * @file searchingComparisonLab.js
 * Searching Comparison Laboratory Engine for AlgoLens Phase 02.1.
 *
 * Compares compatible searching algorithms side-by-side on a shared array & target
 * without ever silently mutating/sorting user input, while clearly separating
 * 2D matrix searching from 1D array comparisons and respecting differing result semantics
 * (exact match vs first/last occurrence vs insertion boundary).
 */

import { SEARCHING_CATALOGUE, SearchingImplementationStatus } from './searchingCatalogue.js';
import { loadSearchingAdapterById } from './lazySearchingLoader.js';
import { validateFrames } from '../../engine/frameValidator.js';
import { SearchResultType } from '../../engine/searchingContract.js';

export const RESULT_SEMANTIC_LABELS = Object.freeze({
  [SearchResultType.EXACT_MATCH]: 'Exact Match (any valid index)',
  [SearchResultType.FIRST_OCCURRENCE]: 'First Occurrence (min index)',
  [SearchResultType.LAST_OCCURRENCE]: 'Last Occurrence (max index)',
  [SearchResultType.INSERTION_BOUNDARY]: 'Insertion Boundary [0..n]',
  [SearchResultType.MATRIX_COORDINATE]: '2D Matrix Coordinate',
});

/**
 * Comparable profiles across all 20 catalogued searching algorithms.
 */
export function getComparableSearchingProfiles() {
  return SEARCHING_CATALOGUE.map((entry) => ({
    id: entry.id,
    name: entry.name,
    status: entry.status,
    batch: entry.batch,
    isVariant: entry.isVariant,
    variantOf: entry.variantOf,
    primaryCategory: entry.primaryCategory,
    tags: [...entry.categoryTags],
    resultType: entry.resultType,
    resultSemanticLabel: RESULT_SEMANTIC_LABELS[entry.resultType] || entry.resultType,
    requiresMatrix: Boolean(entry.inputConstraints?.requiresMatrix),
    requiresSorted: Boolean(entry.inputConstraints?.requiresSorted),
    best: entry.complexity.best,
    average: entry.complexity.average,
    worst: entry.complexity.worst,
    space: entry.complexity.space,
  }));
}

function buildSearchingComparisonRow(adapter, cleanInput, options = {}) {
  const catalogueEntry = SEARCHING_CATALOGUE.find((item) => item.id === adapter.id);
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rawFrames = adapter.generateFrames(cleanInput);
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const frames = validateFrames(rawFrames);
  const finalFrame = frames[frames.length - 1];
  const custom = finalFrame.stats?.custom || {};
  const result = finalFrame.metadata?.searchResult || {};

  return {
    id: adapter.id,
    name: adapter.name,
    category: adapter.category,
    subCategory: adapter.subCategory || catalogueEntry?.primaryCategory,
    resultType: result.resultType || adapter.resultType || catalogueEntry?.resultType,
    resultSemanticLabel:
      RESULT_SEMANTIC_LABELS[adapter.resultType || catalogueEntry?.resultType] || 'Search Result',
    searchResult: result,
    best: catalogueEntry?.complexity?.best ?? adapter.complexity?.time?.best ?? '—',
    average: catalogueEntry?.complexity?.average ?? adapter.complexity?.time?.average ?? '—',
    worst: catalogueEntry?.complexity?.worst ?? adapter.complexity?.time?.worst ?? '—',
    space: catalogueEntry?.complexity?.space ?? adapter.complexity?.space?.auxiliary ?? '—',
    steps: frames.length,
    genDurationMs: Number((t1 - t0).toFixed(2)),
    stats: { ...finalFrame.stats },
    targetComparisons:
      typeof custom.targetComparisons === 'number'
        ? custom.targetComparisons
        : typeof finalFrame.stats?.comparisons === 'number'
          ? finalFrame.stats.comparisons
          : null,
    probes: typeof custom.probes === 'number' ? custom.probes : null,
    reads: typeof finalFrame.stats?.reads === 'number' ? finalFrame.stats.reads : null,
    iterations: typeof custom.iterations === 'number' ? custom.iterations : null,
    rangeReductions: typeof custom.rangeReductions === 'number' ? custom.rangeReductions : null,
    ...(options?.includeFrames ? { frames } : {}),
  };
}

/**
 * Compares up to 3 compatible 1D searching algorithms asynchronously on `{ array, target }`.
 * Rejects 2D matrix adapters or domain-incompatible inputs cleanly without mutating user input.
 */
export async function compareSearchingAdaptersAsync(adapterIds, input, options = {}) {
  const uniqueIds = Array.from(new Set(Array.isArray(adapterIds) ? adapterIds : [])).slice(0, 3);
  const results = [];
  const skipped = [];

  const array = Array.isArray(input?.array) ? [...input.array] : [];
  const target = input?.target;

  const loaded = await Promise.all(
    uniqueIds.map(async (id) => ({
      id,
      entry: SEARCHING_CATALOGUE.find((item) => item.id === id) || null,
      adapter: await loadSearchingAdapterById(id),
    }))
  );

  for (const { id, entry, adapter } of loaded) {
    if (!adapter || entry?.status === SearchingImplementationStatus.PLANNED) {
      skipped.push({ id, name: entry?.name || id, reason: 'Adapter module not found.' });
      continue;
    }

    if (adapter.inputConstraints?.requiresMatrix) {
      skipped.push({
        id,
        name: adapter.name,
        reason:
          '2D Matrix Search operates on sorted 2D grids and cannot be compared directly against 1D array algorithms.',
      });
      continue;
    }

    const payload = {
      array: [...array],
      target,
      ...(adapter.inputConstraints?.supportsBlockSize && options.blockSize !== undefined
        ? { blockSize: options.blockSize }
        : {}),
      ...(adapter.inputConstraints?.supportsStartHint && options.startHint !== undefined
        ? { startHint: options.startHint }
        : {}),
    };

    const inputCheck = adapter.validateInput(payload);
    if (!inputCheck.isValid) {
      skipped.push({
        id,
        name: adapter.name,
        reason: inputCheck.error || 'Input did not satisfy algorithm domain constraints.',
      });
      continue;
    }

    results.push(buildSearchingComparisonRow(adapter, inputCheck.sanitizedInput, options));
  }

  const distinctSemantics = new Set(results.map((r) => r.resultType));
  return {
    input: { array: [...array], target },
    results,
    skipped,
    hasMixedResultSemantics: distinctSemantics.size > 1,
  };
}
