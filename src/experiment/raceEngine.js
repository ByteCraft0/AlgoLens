/**
 * @file raceEngine.js
 * Core P06 Race Arena engine supporting Mode A (Visual), Mode B (Operation-Count),
 * and Mode C (Measured Benchmark) with independent input copies, correctness oracles,
 * seeded execution-order rotation, and IQR uncertainty reporting.
 */

import { validateFrames } from '../engine/frameValidator.js';
import { createSeededRng } from './inputGenerators.js';
import { loadRaceAdapter, validateRaceCompatibility } from './algorithmRegistry.js';
import { verifySearchingOutput, verifySortingOutput } from './correctnessOracles.js';

export const RACE_MODES = Object.freeze({
  VISUAL: 'visual',
  OPERATIONS: 'operations',
  BENCHMARK: 'benchmark',
});

/**
 * Compute median, Q1, Q3, IQR, min, and max for a non-empty numeric array.
 */
export function computeBenchmarkStats(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return { min: 0, q1: 0, median: 0, q3: 0, iqr: 0, max: 0, count: 0 };
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const q = (p) => {
    const pos = (sorted.length - 1) * p;
    const base = Math.floor(pos);
    const rest = pos - base;
    if (sorted[base + 1] !== undefined) {
      return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }
    return sorted[base];
  };
  const q1 = q(0.25);
  const median = q(0.5);
  const q3 = q(0.75);
  return {
    min: Number(sorted[0].toFixed(4)),
    q1: Number(q1.toFixed(4)),
    median: Number(median.toFixed(4)),
    q3: Number(q3.toFixed(4)),
    iqr: Number((q3 - q1).toFixed(4)),
    max: Number(sorted[sorted.length - 1].toFixed(4)),
    count: sorted.length,
  };
}

/**
 * Clone input safely so no participant can mutate another participant's input.
 */
export function cloneExperimentInput(domain, input) {
  if (domain === 'searching') {
    return {
      array: Array.isArray(input?.array) ? [...input.array] : [],
      target: input?.target,
    };
  }
  return Array.isArray(input) ? [...input] : [];
}

/**
 * Extract supported operation metrics from a final frame.
 * Unsupported metrics remain null (rendered as N/A in UI).
 */
function extractOperationMetrics(finalFrame, totalFrames) {
  const stats = finalFrame?.stats || {};
  const custom = stats.custom || {};
  const metricOrNull = (val) => (typeof val === 'number' && Number.isFinite(val) ? val : null);

  return {
    steps: totalFrames,
    comparisons: metricOrNull(stats.comparisons),
    reads: metricOrNull(stats.reads),
    writes: metricOrNull(stats.writes),
    swaps: metricOrNull(stats.swaps),
    shifts: metricOrNull(custom.shifts),
    allocations: metricOrNull(
      custom.allocations ?? custom.auxiliaryAllocations ?? custom.maxActiveFrames ?? custom.maxActiveQuickSortFrames
    ),
  };
}

function resolveSearchSemantics(algorithmId) {
  if (algorithmId === 'first-occurrence-search') return 'first-occurrence';
  if (algorithmId === 'last-occurrence-search') return 'last-occurrence';
  if (algorithmId === 'lower-bound') return 'lower-bound';
  if (algorithmId === 'upper-bound') return 'upper-bound';
  return 'exact-match';
}

/**
 * Execute a single participant trace and validate its output with the independent oracle.
 */
function executeParticipantTrace(domain, adapter, rawInput, seed) {
  const isolatedInput = cloneExperimentInput(domain, rawInput);
  const check = adapter.validateInput(isolatedInput);
  if (!check.isValid) {
    return {
      id: adapter.id,
      name: adapter.name,
      error: check.error || 'Input rejected by algorithm preconditions.',
      oracle: {
        passed: false,
        violatedInvariant: 'INPUT_PRECONDITION',
        details: check.error || 'Invalid input.',
        seed,
        inputSnapshot: isolatedInput,
      },
      frames: [],
      metrics: extractOperationMetrics(null, 0),
    };
  }

  const cleanInput = check.sanitizedInput !== undefined ? check.sanitizedInput : isolatedInput;
  const inputSnapshot = cloneExperimentInput(domain, cleanInput);

  const rawFrames = adapter.generateFrames(cloneExperimentInput(domain, cleanInput));
  const frames = validateFrames(rawFrames);
  const finalFrame = frames[frames.length - 1];

  let oracle;
  if (domain === 'searching') {
    const foundIdx =
      typeof finalFrame?.result?.index === 'number'
        ? finalFrame.result.index
        : typeof finalFrame?.foundIndex === 'number'
          ? finalFrame.foundIndex
          : -1;
    oracle = verifySearchingOutput({
      input: inputSnapshot.array,
      target: inputSnapshot.target,
      returnedIndex: foundIdx,
      semantics: resolveSearchSemantics(adapter.id),
      seed,
    });
  } else {
    oracle = verifySortingOutput({
      input: inputSnapshot,
      output: Array.isArray(finalFrame?.state) ? [...finalFrame.state] : [],
      seed,
    });
  }

  return {
    id: adapter.id,
    name: adapter.name,
    error: null,
    oracle,
    frames,
    metrics: extractOperationMetrics(finalFrame, frames.length),
  };
}

/**
 * Run a full Race Arena session across Mode A (visual), Mode B (operations), and Mode C (benchmark).
 */
export async function runAlgorithmRace({
  domain = 'sorting',
  algorithmIds = [],
  input,
  seed = 42,
  warmupRuns = 2,
  measuredRuns = 7,
  includeFrames = true,
  signal = null,
} = {}) {
  const compat = validateRaceCompatibility(domain, algorithmIds);
  if (!compat.compatible) {
    throw new Error(compat.reason);
  }

  const adapters = [];
  for (const id of algorithmIds) {
    if (signal?.aborted) throw new Error('Race cancelled.');
    const adapter = await loadRaceAdapter(domain, id);
    if (!adapter) {
      throw new Error(`Unable to load adapter for "${id}".`);
    }
    adapters.push(adapter);
  }

  // Phase 1: Trace generation & correctness verification (separated from timing)
  const participants = [];
  for (const adapter of adapters) {
    if (signal?.aborted) throw new Error('Race cancelled.');
    const traceResult = executeParticipantTrace(domain, adapter, input, seed);
    participants.push({
      id: traceResult.id,
      name: traceResult.name,
      error: traceResult.error,
      oracle: traceResult.oracle,
      metrics: traceResult.metrics,
      frames: includeFrames ? traceResult.frames : [],
      frameCount: traceResult.frames.length,
      benchmark: null,
    });
  }

  // Phase 2: Sequential measured benchmark with warmup + seeded order rotation
  const safeWarmup = Math.max(0, Math.min(10, Number(warmupRuns) || 0));
  const safeRuns = Math.max(1, Math.min(25, Number(measuredRuns) || 5));
  const samplesById = new Map(adapters.map((a) => [a.id, []]));
  const rng = createSeededRng(seed);

  for (let w = 0; w < safeWarmup; w += 1) {
    for (const adapter of adapters) {
      if (signal?.aborted) throw new Error('Race cancelled.');
      const copy = cloneExperimentInput(domain, input);
      adapter.generateFrames(copy);
    }
  }

  for (let r = 0; r < safeRuns; r += 1) {
    const order = [...adapters];
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    for (const adapter of order) {
      if (signal?.aborted) throw new Error('Race cancelled.');
      const copy = cloneExperimentInput(domain, input);
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      adapter.generateFrames(copy);
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      samplesById.get(adapter.id).push(Math.max(0, t1 - t0));
    }
  }

  for (const p of participants) {
    const rawSamples = samplesById.get(p.id) || [];
    p.benchmark = computeBenchmarkStats(rawSamples);
  }

  // Rank verified participants by median execution time, flagging uncertainty when IQR overlaps
  const verified = participants.filter((p) => p.oracle.passed && !p.error);
  const sortedByMedian = [...verified].sort((a, b) => a.benchmark.median - b.benchmark.median);

  let inconclusiveWinner = false;
  if (sortedByMedian.length >= 2) {
    const first = sortedByMedian[0].benchmark;
    const second = sortedByMedian[1].benchmark;
    if (second.q1 <= first.q3 || Math.abs(second.median - first.median) < 0.05) {
      inconclusiveWinner = true;
    }
  }

  return {
    domain,
    seed,
    warmupRuns: safeWarmup,
    measuredRuns: safeRuns,
    warnings: compat.warnings || [],
    participants,
    winnerId: !inconclusiveWinner && sortedByMedian.length > 0 ? sortedByMedian[0].id : null,
    inconclusiveWinner,
    environment: {
      runtime: 'JavaScript (Browser/Worker)',
      cores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || null : null,
      timingNote:
        'Measured wall-clock time includes JS trace-object allocation in this adapter; browser timer resolution may be coarsened (e.g., 5µs–1ms) for Spectre mitigation.',
    },
  };
}
