/**
 * @file benchmarkHistory.js
 * Account-scoped local benchmark history & CSV/JSON/Markdown exporters (P07.9).
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';

const BENCHMARK_HISTORY_KEY = 'algolens_p07_benchmark_history_v1';
export const MAX_BENCHMARK_HISTORY = 25;

export function listBenchmarkHistory() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getAccountScopedStorageKey(BENCHMARK_HISTORY_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBenchmarkResult(runResult, label = '') {
  if (!runResult || typeof window === 'undefined' || !window.localStorage) return listBenchmarkHistory();
  const existing = listBenchmarkHistory();
  const entry = {
    ...runResult,
    label: String(label || `${runResult.algorithmName} (n=${runResult.dataset?.size})`).slice(0, 80),
  };
  const next = [entry, ...existing.filter((e) => e.id !== entry.id)].slice(0, MAX_BENCHMARK_HISTORY);
  try {
    window.localStorage.setItem(getAccountScopedStorageKey(BENCHMARK_HISTORY_KEY), JSON.stringify(next));
  } catch {
    // Ignore quota errors gracefully
  }
  return next;
}

export function deleteBenchmarkHistoryItem(id) {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  const next = listBenchmarkHistory().filter((e) => e.id !== id);
  try {
    window.localStorage.setItem(getAccountScopedStorageKey(BENCHMARK_HISTORY_KEY), JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearBenchmarkHistory() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountScopedStorageKey(BENCHMARK_HISTORY_KEY));
  } catch {
    // Ignore
  }
}

export function exportBenchmarkCsv(runResult) {
  if (!runResult) return '';
  const header = [
    'algorithm',
    'size',
    'distribution',
    'seed',
    'language',
    'status',
    'correctness',
    'compile_mean_ms',
    'exec_mean_ms',
    'exec_median_ms',
    'exec_min_ms',
    'exec_max_ms',
    'exec_stddev_ms',
    'total_mean_ms',
  ].join(',');

  const rows = (runResult.results || []).map((r) =>
    [
      runResult.algorithmId,
      runResult.dataset?.size ?? '',
      runResult.dataset?.distribution ?? '',
      runResult.dataset?.seed ?? '',
      r.languageId,
      r.status,
      r.correctness,
      r.compileStats?.mean ?? '',
      r.execStats?.mean ?? '',
      r.execStats?.median ?? '',
      r.execStats?.min ?? '',
      r.execStats?.max ?? '',
      r.execStats?.stdDev ?? '',
      r.totalStats?.mean ?? '',
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function exportBenchmarkJson(runResult) {
  return JSON.stringify(
    {
      algolensBenchmarkExport: 1,
      exportedAt: new Date().toISOString(),
      result: runResult,
    },
    null,
    2
  );
}
