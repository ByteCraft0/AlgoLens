/**
 * @file comparisonLab.js
 * Reusable Sorting Comparison Laboratory Foundation (Phase 01.F).
 *
 * Provides structured trait descriptors across all catalogued sorting algorithms
 * and an explicit execution comparison runner strictly for AVAILABLE implemented adapters.
 * Never simulates or fabricates metrics for planned algorithms.
 */

import { SORTING_CATALOGUE, SortingImplementationStatus } from './sortingCatalogue.js';
import { getAdapterById } from '../registry.js';
import { validateFrames } from '../../engine/frameValidator.js';

/**
 * Registers comparable conceptual + complexity traits for any catalogued sorting algorithm.
 * @returns {Array<{ id: string, name: string, status: string, tags: string[], best: string, average: string, worst: string, space: string, stable: boolean, inPlace: boolean }>}
 */
export function getComparableSortingProfiles() {
  return SORTING_CATALOGUE.map((entry) => ({
    id: entry.id,
    name: entry.name,
    status: entry.status,
    tier: entry.tier,
    primaryCategory: entry.primaryCategory,
    tags: [...entry.categoryTags],
    best: entry.complexity.best,
    average: entry.complexity.average,
    worst: entry.complexity.worst,
    space: entry.complexity.space,
    stable: entry.complexity.stable,
    inPlace: entry.complexity.inPlace,
  }));
}

/**
 * Runs explicit step-by-step metric comparisons ONLY across selected AVAILABLE adapters
 * for a shared input array. Planned algorithms are rejected cleanly without fake data.
 *
 * @param {string[]} adapterIds
 * @param {number[]} input
 * @param {{ order?: 'asc'|'desc' }} [options]
 * @returns {{ input: number[], results: Array<Record<string, any>>, skipped: Array<{ id: string, reason: string }> }}
 */
export function compareAvailableSortingAdapters(adapterIds, input, options = {}) {
  const uniqueIds = Array.from(new Set(Array.isArray(adapterIds) ? adapterIds : []));
  const results = [];
  const skipped = [];

  for (const id of uniqueIds) {
    const adapter = getAdapterById(id);
    const catalogueEntry = SORTING_CATALOGUE.find((item) => item.id === id);

    if (!adapter || catalogueEntry?.status === SortingImplementationStatus.PLANNED) {
      skipped.push({
        id,
        reason: 'Algorithm is planned and has no executable adapter implemented yet.',
      });
      continue;
    }

    const inputCheck = adapter.validateInput(input);
    if (!inputCheck.isValid) {
      skipped.push({
        id,
        reason: inputCheck.error || 'Input did not satisfy adapter constraints.',
      });
      continue;
    }

    const cleanInput = inputCheck.sanitizedInput !== undefined ? inputCheck.sanitizedInput : [...input];
    const frames = validateFrames(adapter.generateFrames(cleanInput, options));
    const finalFrame = frames[frames.length - 1];
    const custom = finalFrame.stats?.custom || {};

    results.push({
      id: adapter.id,
      name: adapter.name,
      category: adapter.category,
      steps: frames.length,
      comparisons: finalFrame.stats.comparisons,
      swaps: finalFrame.stats.swaps,
      reads: finalFrame.stats.reads,
      writes: finalFrame.stats.writes,
      maxRecursionDepth:
        typeof custom.maxDepthReached === 'number'
          ? custom.maxDepthReached
          : typeof custom.recursionDepth === 'number'
            ? custom.recursionDepth
            : 0,
      maxActiveFrames:
        typeof custom.maxActiveFrames === 'number'
          ? custom.maxActiveFrames
          : typeof custom.maxActiveQuickSortFrames === 'number'
            ? custom.maxActiveQuickSortFrames
            : 0,
      stable: Boolean(adapter.educational?.stability?.isStable),
      inPlace: Boolean(catalogueEntry?.complexity?.inPlace),
      finalState: [...finalFrame.state],
    });
  }

  return {
    input: Array.isArray(input) ? [...input] : [],
    results,
    skipped,
  };
}
