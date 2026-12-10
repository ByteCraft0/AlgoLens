/**
 * @file perfMonitor.js
 * Lightweight development-only performance instrumentation for AlgoLens.
 * Zero external telemetry, zero PII collection, bounded ring-buffer storage,
 * and negligible overhead in production builds.
 */

const MAX_PERF_ENTRIES = 100;
const metricsBuffer = [];

export function isPerfInstrumentationEnabled() {
  const isDev =
    typeof import.meta !== 'undefined' &&
    Boolean(import.meta.env && import.meta.env.DEV);
  return isDev || Boolean(globalThis.__ALGOLENS_PERF_DEBUG__);
}

export function recordPerfMetric(name, durationMs, meta = null) {
  if (!isPerfInstrumentationEnabled()) return null;
  const entry = {
    name: String(name),
    durationMs: Number(Number(durationMs).toFixed(2)),
    timestamp: Date.now(),
    ...(meta ? { meta } : {}),
  };
  metricsBuffer.push(entry);
  if (metricsBuffer.length > MAX_PERF_ENTRIES) {
    metricsBuffer.shift();
  }
  return entry;
}

export function measurePerfSync(name, fn, meta = null) {
  if (!isPerfInstrumentationEnabled()) {
    return fn();
  }
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    return fn();
  } finally {
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    recordPerfMetric(name, t1 - t0, meta);
  }
}

export function getPerfSnapshot() {
  return [...metricsBuffer];
}

export function clearPerfMetrics() {
  metricsBuffer.length = 0;
}
