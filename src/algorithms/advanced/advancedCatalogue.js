/**
 * @file advancedCatalogue.js
 * Lookup helpers for Phase 06 Advanced Algorithms.
 */

import { ADVANCED_INDEX } from './advancedIndex.js';

const BY_ID = new Map(ADVANCED_INDEX.map((entry) => [entry.id, entry]));

export function getAdvancedAlgorithmById(id) {
  return BY_ID.get(id) || null;
}

export function getAllAdvancedAlgorithms() {
  return ADVANCED_INDEX;
}
