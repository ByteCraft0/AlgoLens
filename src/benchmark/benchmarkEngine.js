/**
 * @file benchmarkEngine.js
 * Fair, sequential Cross-Language Benchmark Measurement Engine (P07.9).
 * Separates compilation duration from execution duration, verifies output correctness,
 * records warm-up and measured iterations separately, and never fabricates results.
 */

import { EXECUTION_MODES, EXECUTION_STATUS } from '../execution/executionContract.js';
import { BENCHMARK_LIMITS } from './benchmarkCatalog.js';

export function computeTimingStats(samples) {
  const valid = samples.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) {
    return { count: 0, min: null, max: null, mean: null, median: null, stdDev: null, p95: null };
  }
  const sorted = [...valid].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, x) => acc + x, 0);
  const mean = sum / sorted.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const variance = sorted.reduce((acc, x) => acc + (x - mean) ** 2, 0) / sorted.length;
  const stdDev = Math.sqrt(variance);
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));

  return {
    count: sorted.length,
    min: Number(sorted[0].toFixed(2)),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
    mean: Number(mean.toFixed(2)),
    median: Number(median.toFixed(2)),
    stdDev: Number(stdDev.toFixed(2)),
    p95: sorted.length >= 5 ? Number(sorted[p95Idx].toFixed(2)) : null,
  };
}

function entryNameForLang(languageId) {
  switch (languageId) {
    case 'c': return 'bench.c';
    case 'cpp': return 'bench.cpp';
    case 'java': return 'Main.java';
    case 'python': return 'bench.py';
    default: return 'bench.js';
  }
}

export async function runCrossLanguageBenchmark({
  controller,
  algorithm,
  languages = ['js-subset', 'python', 'c', 'cpp', 'java'],
  size = 500,
  distribution = 'random',
  seed = 42,
  warmupRuns = 1,
  measuredRuns = 3,
  isCancelled = () => false,
  onProgress = () => {},
}) {
  if (!controller || !algorithm) {
    throw new Error('Benchmark controller and algorithm are required.');
  }

  const safeWarmup = Math.min(BENCHMARK_LIMITS.MAX_WARMUP_RUNS, Math.max(0, Number(warmupRuns) || 0));
  const safeMeasured = Math.min(BENCHMARK_LIMITS.MAX_MEASURED_RUNS, Math.max(1, Number(measuredRuns) || 1));
  const dataset = algorithm.buildDataset(size, distribution, seed);
  const results = [];

  for (const languageId of languages) {
    if (isCancelled()) break;
    const source = algorithm.sources[languageId];
    if (!source) {
      results.push({
        languageId,
        status: 'unsupported',
        correctness: 'unsupported',
        compileStats: null,
        execStats: null,
        totalStats: null,
        warmupIterations: [],
        measuredIterations: [],
        error: `No benchmark harness for ${languageId}.`,
      });
      continue;
    }

    const entryFile = entryNameForLang(languageId);
    const warmupIterations = [];
    const measuredIterations = [];
    let correctness = 'passed';
    let failureStatus = 'ok';
    let lastError = null;
    let runtimeVersion = null;
    let languageStandard = null;

    const totalIter = safeWarmup + safeMeasured;
    for (let iter = 0; iter < totalIter; iter += 1) {
      if (isCancelled()) {
        failureStatus = 'cancelled';
        break;
      }
      const isWarmup = iter < safeWarmup;
      onProgress({
        languageId,
        iteration: iter + 1,
        totalIterations: totalIter,
        phase: isWarmup ? 'warmup' : 'measured',
      });

      const res = await controller.run({
        languageId,
        entryFile,
        sourceFiles: [{ name: entryFile, content: source }],
        stdin: dataset.stdin,
        mode: EXECUTION_MODES.RUN,
      });

      runtimeVersion = res.runtimeVersion || runtimeVersion;
      languageStandard = res.languageStandard || languageStandard;

      if (res.cancelled || res.status === EXECUTION_STATUS.CANCELLED) {
        failureStatus = 'cancelled';
        lastError = res.error || 'Cancelled';
        break;
      }

      if (!res.ok) {
        failureStatus = res.status === EXECUTION_STATUS.UNAVAILABLE ? 'unavailable' : res.status === EXECUTION_STATUS.COMPILE_ERROR ? 'compile_error' : 'runtime_error';
        correctness = 'failed';
        lastError = res.error || 'Execution failed.';
        break;
      }

      const actualOut = String(res.stdout || '').trim();
      const verified = actualOut === dataset.expected;
      if (!verified) {
        correctness = 'output_mismatch';
        failureStatus = 'incorrect';
        lastError = 'Output did not match expected oracle.';
      }

      const record = {
        iteration: iter + 1,
        compileDurationMs: typeof res.compileDurationMs === 'number' ? res.compileDurationMs : 0,
        executionDurationMs: typeof res.executionDurationMs === 'number' ? res.executionDurationMs : null,
        totalDurationMs: typeof res.totalDurationMs === 'number' ? res.totalDurationMs : null,
        verified,
      };

      if (isWarmup) warmupIterations.push(record);
      else measuredIterations.push(record);
    }

    const validForTiming = failureStatus === 'ok' && correctness === 'passed';
    results.push({
      languageId,
      status: failureStatus,
      correctness,
      runtimeVersion,
      languageStandard,
      compileStats: validForTiming ? computeTimingStats(measuredIterations.map((m) => m.compileDurationMs)) : null,
      execStats: validForTiming ? computeTimingStats(measuredIterations.map((m) => m.executionDurationMs)) : null,
      totalStats: validForTiming ? computeTimingStats(measuredIterations.map((m) => m.totalDurationMs)) : null,
      warmupIterations,
      measuredIterations,
      error: lastError,
    });
  }

  return {
    id: `bench-${Date.now()}`,
    timestamp: new Date().toISOString(),
    algorithmId: algorithm.id,
    algorithmName: algorithm.name,
    theoreticalComplexity: algorithm.theoreticalComplexity,
    dataset: {
      size: dataset.size,
      distribution: dataset.distribution,
      seed: dataset.seed,
    },
    warmupRuns: safeWarmup,
    measuredRuns: safeMeasured,
    results,
  };
}
