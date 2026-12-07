/**
 * @file catalogue.js
 * Lookup helpers and compatible studio family groupings for Phase 04 Trees & Hashing.
 */

import { TREE_HASH_INDEX } from './treeIndex.js';

const BY_ID = new Map(TREE_HASH_INDEX.map((entry) => [entry.id, entry]));

export function getTreeOrHashById(id) {
  return BY_ID.get(id) || null;
}

export function getAllTreeAndHashEntries() {
  return TREE_HASH_INDEX;
}

export function getCompatibleSiblings(id) {
  const entry = BY_ID.get(id);
  if (!entry) return [];
  if (entry.studioFamily === 'heap') {
    // Heap studio lists min-heap, max-heap, priority-queue (explicit rebuild on switch)
    return TREE_HASH_INDEX.filter((e) => e.studioFamily === 'heap');
  }
  return TREE_HASH_INDEX.filter((e) => e.studioFamily === entry.studioFamily);
}
