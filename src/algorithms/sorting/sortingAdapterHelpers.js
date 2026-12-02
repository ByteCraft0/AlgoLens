/**
 * @file sortingAdapterHelpers.js
 * Shared pure-JS utilities reused across Phase 01.COMPLETE sorting adapters to avoid
 * duplicating input parsing, PRNG seeding, gap schedules, or immutable snapshot helpers.
 */

import { validateSortingInput } from '../../engine/sortingContract.js';

/**
 * Parses numeric array input or `{ array, order, gapSequence, radixBase, bucketCount, randomSeed }` payload.
 * @param {any} input
 * @param {Record<string, any>} [options]
 * @returns {{ array: any[]|null, order: 'asc'|'desc', gapSequence: string, radixBase: number, bucketCount: number, randomSeed: number }}
 */
export function parseSortingPayload(input, options = {}) {
  const isObj = input && typeof input === 'object' && !Array.isArray(input);
  const array = Array.isArray(input)
    ? input
    : isObj && Array.isArray(input.array)
      ? input.array
      : null;

  const order =
    options?.order === 'desc' || (isObj && input.order === 'desc') ? 'desc' : 'asc';

  const gapSequence = String(
    options?.gapSequence || (isObj && input.gapSequence) || 'shell'
  ).toLowerCase();

  const rawBase = Number(options?.radixBase ?? (isObj ? input.radixBase : undefined) ?? 10);
  const radixBase = Number.isInteger(rawBase) && [2, 8, 10, 16].includes(rawBase) ? rawBase : 10;

  const rawBuckets = Number(
    options?.bucketCount ?? (isObj ? input.bucketCount : undefined) ?? 5
  );
  const bucketCount = Number.isInteger(rawBuckets) && rawBuckets >= 2 && rawBuckets <= 16 ? rawBuckets : 5;

  const rawSeed = Number(options?.randomSeed ?? (isObj ? input.randomSeed : undefined) ?? 42);
  const randomSeed = Number.isFinite(rawSeed) ? Math.trunc(rawSeed) : 42;

  return { array, order, gapSequence, radixBase, bucketCount, randomSeed };
}

/**
 * Shared adapter validateInput helper supporting optional config fields without mutating user input.
 */
export function validateConfiguredSortingInput(input, constraints) {
  const { array, order, gapSequence, radixBase, bucketCount, randomSeed } =
    parseSortingPayload(input);
  const isObj = input && typeof input === 'object' && !Array.isArray(input);

  if (constraints?.supportsGapSequence && isObj && input.gapSequence !== undefined) {
    const allowed = constraints.gapSequences || ['shell', 'knuth', 'ciura'];
    if (!allowed.includes(String(input.gapSequence).toLowerCase())) {
      return {
        isValid: false,
        error: `Unsupported gap sequence "${input.gapSequence}". Choose one of: ${allowed.join(', ')}.`,
      };
    }
  }

  if (constraints?.supportsRadixBase && isObj && input.radixBase !== undefined) {
    const b = Number(input.radixBase);
    const allowed = constraints.radixBases || [2, 8, 10, 16];
    if (!Number.isInteger(b) || !allowed.includes(b)) {
      return {
        isValid: false,
        error: `Unsupported radix base ${input.radixBase}. Supported bases: ${allowed.join(', ')}.`,
      };
    }
  }

  if (constraints?.supportsBucketCount && isObj && input.bucketCount !== undefined) {
    const k = Number(input.bucketCount);
    if (!Number.isInteger(k) || k < 2 || k > 16) {
      return {
        isValid: false,
        error: `Bucket count must be an integer between 2 and 16 (got ${input.bucketCount}).`,
      };
    }
  }

  if (constraints?.supportsRandomSeed && isObj && input.randomSeed !== undefined) {
    const s = Number(input.randomSeed);
    if (!Number.isFinite(s) || !Number.isInteger(s)) {
      return {
        isValid: false,
        error: `Random seed must be a finite integer (got ${input.randomSeed}).`,
      };
    }
  }

  const baseCheck = validateSortingInput(array, constraints);
  if (!baseCheck.isValid) {
    return baseCheck;
  }

  const hasExtras =
    isObj &&
    (input.order === 'desc' ||
      input.gapSequence !== undefined ||
      input.radixBase !== undefined ||
      input.bucketCount !== undefined ||
      input.randomSeed !== undefined);

  if (hasExtras) {
    return {
      isValid: true,
      sanitizedInput: {
        array: baseCheck.sanitizedInput,
        order,
        ...(constraints?.supportsGapSequence ? { gapSequence } : {}),
        ...(constraints?.supportsRadixBase ? { radixBase } : {}),
        ...(constraints?.supportsBucketCount ? { bucketCount } : {}),
        ...(constraints?.supportsRandomSeed ? { randomSeed } : {}),
      },
    };
  }

  return { isValid: true, sanitizedInput: baseCheck.sanitizedInput };
}

/**
 * Deterministic 32-bit Mulberry32 PRNG for reproducible seeded visualizations.
 */
export function createSeededGenerator(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes strictly descending integer gap schedule ending at 1 for n > 1.
 */
export function buildGapSchedule(n, sequenceName = 'shell') {
  if (n <= 1) return [];
  if (sequenceName === 'knuth') {
    const gaps = [];
    let h = 1;
    while (h < Math.ceil(n / 3) || (gaps.length === 0 && h < n)) {
      gaps.push(h);
      h = 3 * h + 1;
    }
    return gaps.reverse();
  }
  if (sequenceName === 'ciura') {
    const ciura = [1, 4, 10, 23, 57];
    const gaps = ciura.filter((g) => g < n);
    if (gaps.length === 0) return [1];
    return gaps.reverse();
  }
  // Canonical Shell halving schedule (floor(n/2), floor(n/4), ..., 1)
  const gaps = [];
  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    gaps.push(gap);
  }
  return gaps;
}

/**
 * Builds deterministic array slice indices [start..end].
 */
export function makeRange(start, end) {
  const res = [];
  for (let i = start; i <= end; i++) {
    res.push(i);
  }
  return res;
}
