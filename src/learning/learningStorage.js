/**
 * @file learningStorage.js
 * Account-scoped, bounded, corruption-tolerant persistence for P04 Interactive Learning.
 * Reuses AlgoLens account isolation and local-day semantics without external transmission.
 */

import {
  getActiveAccountScope,
  getLocalDateKey,
  safeGetItem,
  safeSetItem,
} from '../services/storageService.js';

const BASE_KEYS = {
  ATTEMPTS: 'algolens_learning_attempts_v1',
  MISTAKES: 'algolens_learning_mistakes_v1',
  SESSIONS: 'algolens_learning_sessions_v1',
};

export const MAX_ATTEMPT_RECORDS = 500;
export const MAX_MISTAKE_RECORDS = 250;
export const MAX_SAVED_SESSIONS = 20;

function scopedLearningKey(baseKey, accountId = getActiveAccountScope()) {
  if (!accountId) return baseKey;
  return `${baseKey}::acct:${accountId}`;
}

function emitLearningUpdated() {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent('algolens:storage-updated', { detail: { area: 'learning' } }));
  } catch {
    // Ignore in restricted environments
  }
}

function sanitizeAttemptRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.challengeId !== 'string' || !raw.challengeId.trim()) return null;
  if (typeof raw.algorithmId !== 'string' || !raw.algorithmId.trim()) return null;
  if (typeof raw.isCorrect !== 'boolean') return null;
  const ts = typeof raw.timestamp === 'string' && !Number.isNaN(Date.parse(raw.timestamp))
    ? raw.timestamp
    : new Date().toISOString();
  const hintsUsed = Math.max(0, Math.min(4, Math.floor(Number(raw.hintsUsed) || 0)));
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `${raw.challengeId}:${ts}`,
    challengeId: raw.challengeId,
    algorithmId: raw.algorithmId,
    categoryKey: typeof raw.categoryKey === 'string' ? raw.categoryKey : 'general',
    challengeType: typeof raw.challengeType === 'string' ? raw.challengeType : 'concept',
    difficulty: typeof raw.difficulty === 'string' ? raw.difficulty : 'beginner',
    learningObjective: typeof raw.learningObjective === 'string' ? raw.learningObjective : '',
    isCorrect: raw.isCorrect,
    hintsUsed,
    outcome: raw.isCorrect ? (hintsUsed > 0 ? 'guided_correct' : 'independent_correct') : 'incorrect',
    timestamp: ts,
    localDay: typeof raw.localDay === 'string' && raw.localDay ? raw.localDay : getLocalDateKey(new Date(ts)),
  };
}

function sanitizeMistakeRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.challengeId !== 'string' || !raw.challengeId.trim()) return null;
  const ts = typeof raw.timestamp === 'string' && !Number.isNaN(Date.parse(raw.timestamp))
    ? raw.timestamp
    : new Date().toISOString();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `m:${raw.challengeId}:${ts}`,
    challengeId: raw.challengeId,
    algorithmId: typeof raw.algorithmId === 'string' ? raw.algorithmId : 'unknown',
    categoryKey: typeof raw.categoryKey === 'string' ? raw.categoryKey : 'general',
    challengeType: typeof raw.challengeType === 'string' ? raw.challengeType : 'concept',
    question: typeof raw.question === 'string' ? raw.question : '',
    learnerAnswer: raw.learnerAnswer ?? null,
    learnerAnswerSummary: typeof raw.learnerAnswerSummary === 'string'
      ? raw.learnerAnswerSummary
      : String(raw.learnerAnswer ?? ''),
    correctAnswerSummary: typeof raw.correctAnswerSummary === 'string' ? raw.correctAnswerSummary : '',
    explanation: typeof raw.explanation === 'string' ? raw.explanation : '',
    hintsUsed: Math.max(0, Math.min(4, Math.floor(Number(raw.hintsUsed) || 0))),
    timestamp: ts,
    localDay: typeof raw.localDay === 'string' && raw.localDay ? raw.localDay : getLocalDateKey(new Date(ts)),
    resolvedOnRetry: Boolean(raw.resolvedOnRetry),
    resolvedAt: typeof raw.resolvedAt === 'string' ? raw.resolvedAt : null,
  };
}

export function getLearningAttempts() {
  const key = scopedLearningKey(BASE_KEYS.ATTEMPTS);
  const stored = safeGetItem(key, { version: 1, items: [] });
  if (!stored || !Array.isArray(stored.items)) return [];
  return stored.items.map(sanitizeAttemptRecord).filter(Boolean);
}

export function recordLearningAttempt(attemptInput, now = new Date()) {
  const ts = now instanceof Date && !Number.isNaN(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const localDay = getLocalDateKey(new Date(ts));
  const record = sanitizeAttemptRecord({
    ...attemptInput,
    timestamp: attemptInput?.timestamp || ts,
    localDay: attemptInput?.localDay || localDay,
  });
  if (!record) return getLearningAttempts();

  const existing = getLearningAttempts();
  const next = [record, ...existing].slice(0, MAX_ATTEMPT_RECORDS);
  safeSetItem(scopedLearningKey(BASE_KEYS.ATTEMPTS), { version: 1, items: next });
  emitLearningUpdated();
  return next;
}

export function getMistakeHistory() {
  const key = scopedLearningKey(BASE_KEYS.MISTAKES);
  const stored = safeGetItem(key, { version: 1, items: [] });
  if (!stored || !Array.isArray(stored.items)) return [];
  return stored.items.map(sanitizeMistakeRecord).filter(Boolean);
}

export function recordMistakeEntry(mistakeInput, now = new Date()) {
  const ts = now instanceof Date && !Number.isNaN(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const localDay = getLocalDateKey(new Date(ts));
  const record = sanitizeMistakeRecord({
    ...mistakeInput,
    timestamp: mistakeInput?.timestamp || ts,
    localDay: mistakeInput?.localDay || localDay,
    resolvedOnRetry: false,
    resolvedAt: null,
  });
  if (!record) return getMistakeHistory();

  const existing = getMistakeHistory();
  const next = [record, ...existing].slice(0, MAX_MISTAKE_RECORDS);
  safeSetItem(scopedLearningKey(BASE_KEYS.MISTAKES), { version: 1, items: next });
  emitLearningUpdated();
  return next;
}

export function markMistakeResolved(challengeId, now = new Date()) {
  if (!challengeId) return getMistakeHistory();
  const ts = now instanceof Date && !Number.isNaN(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const existing = getMistakeHistory();
  let changed = false;
  const next = existing.map((item) => {
    if (item.challengeId === challengeId && !item.resolvedOnRetry) {
      changed = true;
      return { ...item, resolvedOnRetry: true, resolvedAt: ts };
    }
    return item;
  });
  if (changed) {
    safeSetItem(scopedLearningKey(BASE_KEYS.MISTAKES), { version: 1, items: next });
    emitLearningUpdated();
  }
  return next;
}

export function getSavedPracticeSessions() {
  const key = scopedLearningKey(BASE_KEYS.SESSIONS);
  const stored = safeGetItem(key, { version: 1, items: [] });
  if (!stored || !Array.isArray(stored.items)) return [];
  return stored.items.filter(
    (s) => s && typeof s === 'object' && typeof s.id === 'string' && Array.isArray(s.challengeIds)
  );
}

export function savePracticeSessionSnapshot(session) {
  if (!session || typeof session !== 'object' || typeof session.id !== 'string') {
    return getSavedPracticeSessions();
  }
  const existing = getSavedPracticeSessions().filter((s) => s.id !== session.id);
  const next = [session, ...existing].slice(0, MAX_SAVED_SESSIONS);
  safeSetItem(scopedLearningKey(BASE_KEYS.SESSIONS), { version: 1, items: next });
  emitLearningUpdated();
  return next;
}

export function deletePracticeSessionSnapshot(sessionId) {
  const existing = getSavedPracticeSessions();
  const next = existing.filter((s) => s.id !== sessionId);
  safeSetItem(scopedLearningKey(BASE_KEYS.SESSIONS), { version: 1, items: next });
  emitLearningUpdated();
  return next;
}

export function clearLearningDataForActiveAccount() {
  safeSetItem(scopedLearningKey(BASE_KEYS.ATTEMPTS), { version: 1, items: [] });
  safeSetItem(scopedLearningKey(BASE_KEYS.MISTAKES), { version: 1, items: [] });
  safeSetItem(scopedLearningKey(BASE_KEYS.SESSIONS), { version: 1, items: [] });
  emitLearningUpdated();
}
