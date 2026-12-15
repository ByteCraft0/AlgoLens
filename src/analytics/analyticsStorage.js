/**
 * @file analyticsStorage.js
 * Account-scoped, privacy-preserving local Coding Analytics storage (P07.10).
 * Never stores source code, stdin, console output, credentials, or project contents.
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';

const ANALYTICS_EVENTS_KEY = 'algolens_p07_analytics_events_v1';
const ANALYTICS_PREFS_KEY = 'algolens_p07_analytics_prefs_v1';
export const ANALYTICS_SCHEMA_VERSION = 1;
export const MAX_ANALYTICS_EVENTS = 2000;

export const ANALYTICS_EVENT_TYPES = Object.freeze({
  EXECUTION_COMPLETED: 'execution_completed',
  COMPILATION_FAILED: 'compilation_failed',
  EXECUTION_FAILED: 'execution_failed',
  SUBMISSION_COMPLETED: 'submission_completed',
  PRACTICE_COMPLETED: 'practice_completed',
  ALGORITHM_EXPLORED: 'algorithm_explored',
  VISUALIZATION_COMPLETED: 'visualization_completed',
  BENCHMARK_COMPLETED: 'benchmark_completed',
  TEST_PASSED: 'test_passed',
  TEST_FAILED: 'test_failed',
});

export const DEFAULT_ANALYTICS_PREFS = Object.freeze({
  enabled: true,
  hideStreaks: false,
  retentionDays: 365,
});

export function classifyErrorCategory(errorText, status = '') {
  if (status === 'timeout') return 'timeout';
  if (status === 'unavailable') return 'unsupported_feature';
  const msg = String(errorText || '').toLowerCase();
  if (!msg && status !== 'compile_error' && status !== 'runtime_error') return 'none';
  if (msg.includes('filename') || msg.includes('public class')) return 'filename_mismatch';
  if (msg.includes('syntaxerror') || msg.includes('expected') || msg.includes('parse')) return 'syntax_error';
  if (status === 'compile_error' || msg.includes('include') || msg.includes('undeclared')) return 'compile_error';
  if (msg.includes('unsupported') || msg.includes('not supported')) return 'unsupported_feature';
  if (msg.includes('timeout') || msg.includes('timed out')) return 'timeout';
  return 'runtime_error';
}

export function getAnalyticsPrefs() {
  if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_ANALYTICS_PREFS };
  try {
    const raw = window.localStorage.getItem(getAccountScopedStorageKey(ANALYTICS_PREFS_KEY));
    if (!raw) return { ...DEFAULT_ANALYTICS_PREFS };
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed?.enabled !== false,
      hideStreaks: Boolean(parsed?.hideStreaks),
      retentionDays: Math.min(730, Math.max(7, Number(parsed?.retentionDays) || 365)),
    };
  } catch {
    return { ...DEFAULT_ANALYTICS_PREFS };
  }
}

export function saveAnalyticsPrefs(patch) {
  const next = { ...getAnalyticsPrefs(), ...patch };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(getAccountScopedStorageKey(ANALYTICS_PREFS_KEY), JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function listAnalyticsEvents() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getAccountScopedStorageKey(ANALYTICS_EVENTS_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.events) ? parsed.events : [];
  } catch {
    return [];
  }
}

export function recordAnalyticsEvent(event) {
  const prefs = getAnalyticsPrefs();
  if (!prefs.enabled) return { recorded: false, reason: 'disabled' };
  if (!event || typeof event !== 'object' || !event.type) {
    return { recorded: false, reason: 'invalid' };
  }
  if (typeof window === 'undefined' || !window.localStorage) {
    return { recorded: false, reason: 'storage_unavailable' };
  }

  const existing = listAnalyticsEvents();
  const id = String(event.id || `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  if (existing.some((e) => e.id === id)) {
    return { recorded: false, reason: 'duplicate' };
  }

  const cutoffMs = Date.now() - prefs.retentionDays * 86400_000;
  const sanitized = {
    v: ANALYTICS_SCHEMA_VERSION,
    id,
    type: String(event.type),
    timestamp: typeof event.timestamp === 'string' ? event.timestamp : new Date().toISOString(),
    languageId: event.languageId ? String(event.languageId) : null,
    algorithmId: event.algorithmId ? String(event.algorithmId) : null,
    status: event.status ? String(event.status) : 'ok',
    durationMs: typeof event.durationMs === 'number' && Number.isFinite(event.durationMs) ? event.durationMs : null,
    errorCategory: event.errorCategory ? String(event.errorCategory) : 'none',
  };

  const retained = [sanitized, ...existing]
    .filter((e) => {
      const ts = Date.parse(e.timestamp);
      return Number.isFinite(ts) && ts >= cutoffMs;
    })
    .slice(0, MAX_ANALYTICS_EVENTS);

  try {
    window.localStorage.setItem(
      getAccountScopedStorageKey(ANALYTICS_EVENTS_KEY),
      JSON.stringify({ version: ANALYTICS_SCHEMA_VERSION, events: retained })
    );
    return { recorded: true, event: sanitized };
  } catch {
    return { recorded: false, reason: 'quota' };
  }
}

export function clearAnalyticsEvents() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountScopedStorageKey(ANALYTICS_EVENTS_KEY));
  } catch {
    // Ignore
  }
}

export function exportAnalyticsJson() {
  return JSON.stringify(
    {
      algolensAnalyticsExport: ANALYTICS_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      prefs: getAnalyticsPrefs(),
      events: listAnalyticsEvents(),
    },
    null,
    2
  );
}
