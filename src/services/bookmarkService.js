/**
 * AlgoLens Saved Algorithms (Bookmarks) Service
 * - Validates algorithm IDs against the verified 184-entry curriculum registry.
 * - Works 100% locally for Guests and synchronizes with Supabase for authenticated users.
 */

import { getAllCurriculumEntries } from '../data/curriculumMeta.js';
import {
  getActiveAccountScope,
  getSavedAlgorithmIds,
  getStoredBookmarkMap,
  toggleSavedAlgorithmLocal,
} from './storageService.js';

let validAlgorithmIdSet = null;
let entryLookupMap = null;

function ensureRegistryMaps() {
  if (!validAlgorithmIdSet) {
    const entries = getAllCurriculumEntries();
    validAlgorithmIdSet = new Set(entries.map((e) => e.id));
    entryLookupMap = new Map(entries.map((e) => [e.id, e]));
  }
}

export function isValidCurriculumAlgorithmId(algorithmId) {
  ensureRegistryMaps();
  return validAlgorithmIdSet.has(algorithmId);
}

export function getCurriculumEntryByPath(pathname) {
  ensureRegistryMaps();
  for (const entry of entryLookupMap.values()) {
    if (entry.path === pathname) return entry;
  }
  return null;
}

export function getCurriculumEntryById(algorithmId) {
  ensureRegistryMaps();
  return entryLookupMap.get(algorithmId) || null;
}

export function getSavedAlgorithmEntries(accountId = getActiveAccountScope()) {
  ensureRegistryMaps();
  const ids = getSavedAlgorithmIds(accountId);
  return ids
    .map((id) => entryLookupMap.get(id))
    .filter(Boolean);
}

export function isAlgorithmSaved(algorithmId, accountId = getActiveAccountScope()) {
  if (!algorithmId) return false;
  const store = getStoredBookmarkMap(accountId);
  const entry = store.items[algorithmId];
  return Boolean(entry && !entry.deletedAt);
}

export function toggleBookmark(algorithmId, accountId = getActiveAccountScope()) {
  if (!isValidCurriculumAlgorithmId(algorithmId)) {
    return { saved: false, ids: getSavedAlgorithmIds(accountId), valid: false };
  }
  const result = toggleSavedAlgorithmLocal(algorithmId, accountId);
  return { ...result, valid: true };
}
