/**
 * @file algorithmRegistry.js
 * Unified P06 experiment registry and compatibility validator.
 * Reuses existing SORTING_CATALOGUE, SEARCHING_CATALOGUE, and lazy adapter loaders.
 */

import { SORTING_CATALOGUE } from '../algorithms/sorting/sortingCatalogue.js';
import { loadSortingAdapterById } from '../algorithms/sorting/lazySortingLoader.js';
import { SEARCHING_CATALOGUE } from '../algorithms/searching/searchingCatalogue.js';
import { loadSearchingAdapterById } from '../algorithms/searching/lazySearchingLoader.js';

export const RACE_DOMAINS = Object.freeze([
  {
    id: 'sorting',
    label: 'Sorting Algorithms',
    description: 'Compare 2 to 6 sorting algorithms on identical integer arrays.',
    minParticipants: 2,
    maxParticipants: 6,
  },
  {
    id: 'searching',
    label: 'Searching Algorithms',
    description: 'Compare 2 to 6 searching algorithms on identical array + target inputs.',
    minParticipants: 2,
    maxParticipants: 6,
  },
]);

/**
 * Return all race-eligible algorithm descriptors for a given domain.
 * Excludes 2D matrix search from 1D array searching race because its input contract is 2D.
 */
export function getRaceEligibleAlgorithms(domain = 'sorting') {
  if (domain === 'searching') {
    return SEARCHING_CATALOGUE.filter((item) => item.id !== 'sorted-matrix-search').map((item) => ({
      id: item.id,
      name: item.name,
      domain: 'searching',
      category: item.primaryCategory,
      requiresSorted: Boolean(item.inputConstraints?.requiresSorted),
      resultType: item.resultType,
      complexity: item.complexity,
      maxVisualSize: item.inputConstraints?.maxSize ?? 50,
    }));
  }

  return SORTING_CATALOGUE.map((item) => ({
    id: item.id,
    name: item.name,
    domain: 'sorting',
    category: item.primaryCategory,
    requiresSorted: false,
    resultType: 'sorted-array',
    complexity: item.complexity,
    maxVisualSize: item.inputConstraints?.maxSize ?? 50,
  }));
}

/**
 * Validate whether a set of selected algorithm IDs can be raced fairly together.
 * Never silently repairs incompatible selections; returns explicit educational explanations.
 */
export function validateRaceCompatibility(domain, algorithmIds, inputConfig = {}) {
  const uniqueIds = Array.from(new Set(algorithmIds || []));
  if (uniqueIds.length < 2) {
    return {
      compatible: false,
      reason: 'Select at least 2 algorithms to run a fair comparison race.',
      warnings: [],
    };
  }
  if (uniqueIds.length > 6) {
    return {
      compatible: false,
      reason: 'A maximum of 6 algorithms can participate simultaneously.',
      warnings: [],
    };
  }

  const eligible = getRaceEligibleAlgorithms(domain);
  const byId = new Map(eligible.map((a) => [a.id, a]));
  const selected = [];

  for (const id of uniqueIds) {
    const entry = byId.get(id);
    if (!entry) {
      return {
        compatible: false,
        reason: `Algorithm "${id}" does not share the "${domain}" input/output contract and cannot be raced fairly in this domain.`,
        warnings: [],
      };
    }
    selected.push(entry);
  }

  if (domain === 'searching') {
    const resultTypes = new Set(selected.map((s) => s.resultType));
    if (resultTypes.size > 1) {
      return {
        compatible: false,
        reason:
          'Selected searching algorithms have different output contracts (e.g., Exact Match vs Boundary Insertion Index). Group exact-match algorithms together or boundary-search algorithms together for a fair comparison.',
        warnings: [],
      };
    }

    const anyRequiresSorted = selected.some((s) => s.requiresSorted);
    const anyUnsorted = selected.some((s) => !s.requiresSorted);
    const warnings = [];
    if (anyRequiresSorted && anyUnsorted) {
      warnings.push(
        'Sorted-required algorithms (e.g., Binary Search) and unsorted-capable algorithms (e.g., Linear Search) are racing on a sorted input so both preconditions are satisfied.'
      );
    }
    if (anyRequiresSorted && inputConfig.isSorted === false) {
      return {
        compatible: false,
        reason:
          'One or more selected searching algorithms require a sorted ascending array. Explicitly sort or generate a sorted input before racing.',
        warnings: [],
      };
    }
    return { compatible: true, reason: null, warnings, participants: selected };
  }

  return { compatible: true, reason: null, warnings: [], participants: selected };
}

/**
 * Load an executable adapter by domain and ID.
 */
export async function loadRaceAdapter(domain, algorithmId) {
  if (domain === 'searching') {
    return loadSearchingAdapterById(algorithmId);
  }
  return loadSortingAdapterById(algorithmId);
}
