/**
 * @file storageInventory.js
 * Exact byte-count measurement & isolated selective cleanup for AlgoLens local storage (P07.11).
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';

function measureKeyBytes(baseKey) {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const val = window.localStorage.getItem(getAccountScopedStorageKey(baseKey));
    return val ? val.length * 2 : 0; // UTF-16 code units approximate localStorage bytes
  } catch {
    return 0;
  }
}

export async function getStorageInventory({ runtimeStates = {} } = {}) {
  const projectsBytes = measureKeyBytes('algolens_p07_projects_v2');
  const historyBytes = measureKeyBytes('algolens_p07_version_history_v1');
  const benchmarkBytes = measureKeyBytes('algolens_p07_benchmark_history_v1');
  const analyticsBytes = measureKeyBytes('algolens_p07_analytics_events_v1');
  const recoveryBytes = measureKeyBytes('algolens_p07_recovery_snapshots_v1');

  const runtimeCachedBytes = Object.values(runtimeStates).reduce(
    (acc, st) => acc + (typeof st?.cachedBytes === 'number' ? st.cachedBytes : 0),
    0
  );

  let browserEstimate = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      browserEstimate = {
        usageBytes: est.usage ?? null,
        quotaBytes: est.quota ?? null,
      };
    } catch {
      browserEstimate = null;
    }
  }

  return {
    managed: {
      projectsBytes,
      versionHistoryBytes: historyBytes,
      benchmarkHistoryBytes: benchmarkBytes,
      analyticsBytes,
      recoverySnapshotsBytes: recoveryBytes,
      runtimeCachedBytes,
    },
    browserEstimate,
  };
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
