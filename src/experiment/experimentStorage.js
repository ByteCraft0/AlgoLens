/**
 * @file experimentStorage.js
 * Account-scoped local persistence for P06 Race & Stress-Test Arena results.
 * Bounded to 20 records with safe malformed-record recovery.
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';

const BASE_KEY = 'algolens_p06_experiments_v1';
const MAX_RECORDS = 20;

function readStore() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getAccountScopedStorageKey(BASE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
  } catch {
    return [];
  }
}

function writeStore(records) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      getAccountScopedStorageKey(BASE_KEY),
      JSON.stringify(records.slice(0, MAX_RECORDS))
    );
  } catch {
    // Ignore quota errors
  }
}

export function listRecentExperiments() {
  return readStore();
}

export function saveExperimentSummary(entry) {
  if (!entry || typeof entry !== 'object') return readStore();
  const record = {
    id: entry.id || `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: entry.kind === 'stress-test' ? 'stress-test' : 'race',
    title: String(entry.title || 'Algorithm Experiment').slice(0, 120),
    domain: String(entry.domain || 'sorting'),
    distribution: String(entry.distribution || 'uniform-random'),
    algorithmIds: Array.isArray(entry.algorithmIds) ? entry.algorithmIds.slice(0, 6) : [],
    summary: String(entry.summary || '').slice(0, 240),
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  const next = [record, ...readStore().filter((r) => r.id !== record.id)].slice(0, MAX_RECORDS);
  writeStore(next);
  return next;
}

export function clearExperimentHistory() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountScopedStorageKey(BASE_KEY));
  } catch {
    // Ignore
  }
}
