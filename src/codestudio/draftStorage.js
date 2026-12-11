/**
 * @file draftStorage.js
 * Account-scoped, local-only code draft persistence for P07 Code Studio.
 * Bounded inventory (15 drafts max), bounded size (12KB max), and malformed-record recovery.
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';
import { CODE_STUDIO_LIMITS } from './interpreter/limits.js';

const BASE_KEY = 'algolens_p07_code_drafts_v1';
const DRAFT_VERSION = 1;
const MAX_DRAFTS = 15;

function readDrafts() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getAccountScopedStorageKey(BASE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d) =>
        d &&
        typeof d === 'object' &&
        d.version === DRAFT_VERSION &&
        typeof d.id === 'string' &&
        typeof d.title === 'string' &&
        typeof d.source === 'string'
    );
  } catch {
    return [];
  }
}

function writeDrafts(list) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      getAccountScopedStorageKey(BASE_KEY),
      JSON.stringify(list.slice(0, MAX_DRAFTS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function listCodeDrafts() {
  return readDrafts();
}

export function saveCodeDraft({ id, title, source, rawInput = '' }) {
  const safeSource = String(source || '').slice(0, CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH);
  const safeInput = String(rawInput || '').slice(0, CODE_STUDIO_LIMITS.MAX_INPUT_SIZE);
  const safeTitle = String(title || 'Untitled Draft').trim().slice(0, 80) || 'Untitled Draft';

  const record = {
    version: DRAFT_VERSION,
    id: id || `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: safeTitle,
    source: safeSource,
    rawInput: safeInput,
    localOnly: true,
    updatedAt: new Date().toISOString(),
  };

  const next = [record, ...readDrafts().filter((d) => d.id !== record.id)].slice(0, MAX_DRAFTS);
  writeDrafts(next);
  return { saved: record, drafts: next };
}

export function deleteCodeDraft(id) {
  const next = readDrafts().filter((d) => d.id !== id);
  writeDrafts(next);
  return next;
}

export function clearAllCodeDrafts() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountScopedStorageKey(BASE_KEY));
  } catch {
    // Ignore
  }
}
