/**
 * @file catalogue.js
 * Lookup helpers for Phase 05 Graph Algorithms.
 */

import { GRAPH_INDEX } from './graphIndex.js';

const BY_ID = new Map(GRAPH_INDEX.map((entry) => [entry.id, entry]));

export function getGraphAlgorithmById(id) {
  return BY_ID.get(id) || null;
}

export function getAllGraphAlgorithms() {
  return GRAPH_INDEX;
}
