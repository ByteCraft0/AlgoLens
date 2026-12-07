import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  ALL_TWO_POINTER_IDS,
  loadAllTwoPointerAdapters,
} from '../algorithms/twoPointers/lazyTwoPointerLoader.js';
import { TWO_POINTER_CATALOGUE } from '../algorithms/twoPointers/twoPointerCatalogue.js';
import { TWO_POINTER_INDEX } from '../algorithms/twoPointers/twoPointerIndex.js';
import { TEMPLATE_TWO_POINTER_ADAPTER } from '../algorithms/twoPointers/TWO_POINTER_ADAPTER_TEMPLATE.js';
import { generateTwoPointerDataset } from '../algorithms/twoPointers/twoPointerAdapterHelpers.js';
import { runComparableTwoPointerCohort, COMPARABLE_TWO_POINTER_GROUPS } from '../algorithms/twoPointers/twoPointerComparisonLab.js';
import { ADAPTER_REGISTRY, searchRegistry } from '../algorithms/registry.js';
import { validateAdapter, validateFrames, validateFrameSemantics } from '../engine/frameValidator.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { OperationType } from '../engine/types.js';

let adapters = {};

beforeAll(async () => {
  adapters = await loadAllTwoPointerAdapters();
});

const PRESENTATION_OPS = new Set([
  OperationType.INIT,
  OperationType.FOUND,
  OperationType.NOT_FOUND,
  OperationType.COMPLETE,
  OperationType.STAGE_TRANSITION,
  OperationType.POINTER_INIT,
]);

function countFreqMap(arr) {
  const map = new Map();
  for (const x of arr) {
    map.set(x, (map.get(x) || 0) + 1);
  }
  return map;
}

function assertSameMultiset(actual, expected, msg) {
  const fA = countFreqMap(actual);
  const fB = countFreqMap(expected);
  expect(fA.size, msg).toBe(fB.size);
  for (const [k, v] of fB.entries()) {
    expect(fA.get(k), `${msg} (key=${k})`).toBe(v);
  }
}

function bruteThreeSum(arr, target) {
  const sorted = [...arr].sort((a, b) => a - b);
  const seen = new Set();
  const out = [];
  for (let i = 0; i < sorted.length - 2; i++) {
    for (let j = i + 1; j < sorted.length - 1; j++) {
      for (let k = j + 1; k < sorted.length; k++) {
        if (sorted[i] + sorted[j] + sorted[k] === target) {
          const key = `${sorted[i]},${sorted[j]},${sorted[k]}`;
          if (!seen.has(key)) {
            seen.add(key);
            out.push([sorted[i], sorted[j], sorted[k]]);
          }
        }
      }
    }
  }
  return out;
}

function bruteFourSum(arr, target) {
  const sorted = [...arr].sort((a, b) => a - b);
  const seen = new Set();
  const out = [];
  for (let a = 0; a < sorted.length - 3; a++) {
    for (let b = a + 1; b < sorted.length - 2; b++) {
      for (let c = b + 1; c < sorted.length - 1; c++) {
        for (let d = c + 1; d < sorted.length; d++) {
          if (sorted[a] + sorted[b] + sorted[c] + sorted[d] === target) {
            const key = `${sorted[a]},${sorted[b]},${sorted[c]},${sorted[d]}`;
            if (!seen.has(key)) {
              seen.add(key);
              out.push([sorted[a], sorted[b], sorted[c], sorted[d]]);
            }
          }
        }
      }
    }
  }
  return out;
}

function buildTestCases(id) {
  switch (id) {
    case 'pair-with-target-sum':
      return [
        { label: 'empty', input: { array: [], target: 5 } },
        { label: 'single', input: { array: [5], target: 10 } },
        { label: 'two-match', input: { array: [3, 7], target: 10 } },
        { label: 'two-miss', input: { array: [3, 8], target: 10 } },
        { label: 'all-equal-match', input: { array: [4, 4, 4, 4], target: 8 } },
        { label: 'negatives', input: { array: [-12, -5, -2, 0, 3, 9, 14], target: -7 } },
        { label: 'all-pairs-duplicates', input: { array: [-2, -2, 0, 2, 2, 4, 4, 6], target: 2, findAllPairs: true } },
        { label: 'seed-101', input: { array: generateTwoPointerDataset('sorted', 15, 101), target: 12 } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => i * 2 - 20), target: 36 } },
      ];
    case 'container-with-most-water':
      return [
        { label: 'empty', input: { array: [] } },
        { label: 'single', input: { array: [7] } },
        { label: 'two-walls', input: { array: [3, 9] } },
        { label: 'classic', input: { array: [1, 8, 6, 2, 5, 4, 8, 3, 7] } },
        { label: 'all-zeroes', input: { array: [0, 0, 0, 0, 0] } },
        { label: 'all-equal', input: { array: [6, 6, 6, 6, 6] } },
        { label: 'seed-77', input: { array: generateTwoPointerDataset('nonNegativeHeights', 18, 77) } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => (i * 7) % 19) } },
      ];
    case 'trapping-rain-water':
      return [
        { label: 'empty', input: { array: [] } },
        { label: 'two-bars', input: { array: [5, 2] } },
        { label: 'three-basin', input: { array: [4, 0, 4] } },
        { label: 'classic', input: { array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] } },
        { label: 'increasing', input: { array: [1, 2, 3, 4, 5, 6] } },
        { label: 'decreasing', input: { array: [6, 5, 4, 3, 2, 1] } },
        { label: 'seed-55', input: { array: generateTwoPointerDataset('nonNegativeHeights', 20, 55) } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => (i % 5 === 0 ? 12 : i % 4)) } },
      ];
    case 'reverse-array':
      return [
        { label: 'empty', input: { array: [] } },
        { label: 'single', input: { array: [42] } },
        { label: 'odd-duplicates', input: { array: [5, -2, 5, 8, -2] } },
        { label: 'even-negatives', input: { array: [-10, -4, 0, 3, 9, 15] } },
        { label: 'seed-31', input: { array: generateTwoPointerDataset('unsorted', 17, 31) } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => i - 25) } },
      ];
    case 'sorted-squares':
      return [
        { label: 'empty', input: { array: [] } },
        { label: 'single-neg', input: { array: [-9] } },
        { label: 'mixed', input: { array: [-7, -3, 0, 2, 5, 11] } },
        { label: 'all-neg', input: { array: [-12, -8, -4, -1] } },
        { label: 'large-safe-bounds', input: { array: [-10000000, -5, 0, 10000000] } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => i - 25) } },
      ];
    case 'remove-duplicates-sorted-array':
      return [
        { label: 'empty', input: { array: [] } },
        { label: 'single', input: { array: [9] } },
        { label: 'all-equal', input: { array: [4, 4, 4, 4, 4] } },
        { label: 'unique', input: { array: [-5, -1, 0, 3, 8] } },
        { label: 'runs', input: { array: [1, 1, 2, 2, 2, 5, 8, 8, 9] } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => Math.floor(i / 3) - 8) } },
      ];
    case 'remove-element':
      return [
        { label: 'empty', input: { array: [], target: 3 } },
        { label: 'single-match', input: { array: [3], target: 3 } },
        { label: 'single-keep', input: { array: [7], target: 3 } },
        { label: 'all-match', input: { array: [5, 5, 5, 5], target: 5 } },
        { label: 'mixed', input: { array: [3, 2, 2, 3, 4, 3, 7], target: 3 } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => i % 4), target: 2 } },
      ];
    case 'move-zeroes':
      return [
        { label: 'empty', input: { array: [], strategy: 'fill-tail' } },
        { label: 'single-zero', input: { array: [0], strategy: 'fill-tail' } },
        { label: 'all-zeroes', input: { array: [0, 0, 0, 0], strategy: 'fill-tail' } },
        { label: 'canonical-fill', input: { array: [0, 1, 0, 3, 12, 0, 5], strategy: 'fill-tail' } },
        { label: 'single-pass-swap', input: { array: [0, 1, 0, 3, 12, 0, 5], strategy: 'single-pass-swap' } },
        { label: 'max-50', input: { array: Array.from({ length: 50 }, (_, i) => (i % 3 === 0 ? 0 : i - 10)), strategy: 'fill-tail' } },
      ];
    case 'merge-two-sorted-arrays':
      return [
        { label: 'both-empty', input: { arrayA: [], arrayB: [] } },
        { label: 'a-empty', input: { arrayA: [], arrayB: [2, 5, 9] } },
        { label: 'b-empty', input: { arrayA: [-3, 1, 4], arrayB: [] } },
        { label: 'interleaved', input: { arrayA: [1, 4, 7, 10], arrayB: [2, 4, 8, 12, 15] } },
        { label: 'disjoint', input: { arrayA: [-10, -5, 0], arrayB: [5, 10, 15] } },
        { label: 'max-25-each', input: { arrayA: Array.from({ length: 25 }, (_, i) => i * 2 - 20), arrayB: Array.from({ length: 25 }, (_, i) => i * 2 - 19) } },
      ];
    case 'intersection-sorted-arrays':
      return [
        { label: 'empty', input: { arrayA: [], arrayB: [1, 2] } },
        { label: 'both-empty', input: { arrayA: [], arrayB: [] } },
        { label: 'disjoint', input: { arrayA: [1, 3, 5], arrayB: [2, 4, 6] } },
        { label: 'multiset', input: { arrayA: [1, 2, 2, 4, 6, 9], arrayB: [2, 2, 3, 4, 8, 9] } },
        { label: 'all-equal', input: { arrayA: [7, 7, 7, 7], arrayB: [7, 7] } },
        { label: 'max-25-each', input: { arrayA: Array.from({ length: 25 }, (_, i) => Math.floor(i / 2)), arrayB: Array.from({ length: 25 }, (_, i) => Math.floor(i / 3)) } },
      ];
    case 'three-sum':
      return [
        { label: 'empty', input: { array: [], target: 0 } },
        { label: 'two-elems', input: { array: [1, -1], target: 0 } },
        { label: 'classic', input: { array: [-1, 0, 1, 2, -1, -4], target: 0 } },
        { label: 'already-sorted', input: { array: [-4, -1, -1, 0, 1, 2], target: 0 } },
        { label: 'all-equal-match', input: { array: [-3, -3, -3, -3, -3], target: -9 } },
        { label: 'max-20', input: { array: Array.from({ length: 20 }, (_, i) => ((i * 5) % 17) - 8), target: 1 } },
      ];
    case 'four-sum':
      return [
        { label: 'empty', input: { array: [], target: 0 } },
        { label: 'three-elems', input: { array: [1, 2, 3], target: 6 } },
        { label: 'classic', input: { array: [1, 0, -1, 0, -2, 2], target: 0 } },
        { label: 'miss', input: { array: [1, 2, 4, 8, 16], target: 0 } },
        { label: 'all-equal', input: { array: [2, 2, 2, 2, 2], target: 8 } },
        { label: 'max-14', input: { array: Array.from({ length: 14 }, (_, i) => ((i * 3) % 11) - 5), target: 0 } },
      ];
    case 'dutch-national-flag':
      return [
        { label: 'empty', input: { array: [] } },
        { label: 'single', input: { array: [1] } },
        { label: 'classic', input: { array: [2, 0, 2, 1, 1, 0, 2, 1, 0] } },
        { label: 'sort-colors-preset', input: { array: [2, 0, 2, 1, 1, 0], variant: 'sort-colors' } },
        { label: 'all-ones', input: { array: [1, 1, 1, 1] } },
        { label: 'max-50', input: { array: generateTwoPointerDataset('dutchFlag', 50, 91) } },
      ];
    case 'partition-array':
      return [
        { label: 'empty', input: { array: [], pivot: 5 } },
        { label: 'single-lt', input: { array: [2], pivot: 5 } },
        { label: 'classic', input: { array: [9, 3, 7, 1, 8, 2, 5, 4], pivot: 5 } },
        { label: 'all-lt', input: { array: [1, 2, 3, 4], pivot: 10 } },
        { label: 'all-gte', input: { array: [5, 6, 7, 8], pivot: 5 } },
        { label: 'max-50', input: { array: generateTwoPointerDataset('unsorted', 50, 64), pivot: 4 } },
      ];
    default:
      return [];
  }
}

function verifyOracleForAlgorithm(id, input, lastFrame) {
  const res = lastFrame.metadata?.twoPointerResult;
  expect(res, `${id} missing twoPointerResult`).toBeDefined();

  if (id === 'pair-with-target-sum') {
    const arr = input.array;
    const t = input.target;
    const expectedPairs = [];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[i] + arr[j] === t) expectedPairs.push([i, j]);
      }
    }
    if (expectedPairs.length === 0) {
      expect(res.found).toBe(false);
    } else {
      expect(res.found).toBe(true);
      const [l, r] = res.pairIndices;
      expect(l).toBeLessThan(r);
      expect(arr[l] + arr[r]).toBe(t);
    }
    if (input.findAllPairs) {
      const seen = new Set();
      const uniqueExpected = [];
      for (const [i, j] of expectedPairs) {
        const key = `${arr[i]},${arr[j]}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueExpected.push([arr[i], arr[j]]);
        }
      }
      expect(res.pairs.map((p) => p.values)).toEqual(uniqueExpected);
    }
  } else if (id === 'container-with-most-water') {
    const h = input.array;
    let brute = 0;
    for (let i = 0; i < h.length; i++) {
      for (let j = i + 1; j < h.length; j++) {
        brute = Math.max(brute, Math.min(h[i], h[j]) * (j - i));
      }
    }
    expect(res.maxArea).toBe(brute);
  } else if (id === 'trapping-rain-water') {
    const h = input.array;
    const n = h.length;
    let brute = 0;
    if (n >= 3) {
      const pre = new Array(n).fill(0);
      const suf = new Array(n).fill(0);
      pre[0] = h[0];
      for (let i = 1; i < n; i++) pre[i] = Math.max(pre[i - 1], h[i]);
      suf[n - 1] = h[n - 1];
      for (let i = n - 2; i >= 0; i--) suf[i] = Math.max(suf[i + 1], h[i]);
      for (let i = 0; i < n; i++) brute += Math.max(0, Math.min(pre[i], suf[i]) - h[i]);
    }
    expect(res.totalWater).toBe(brute);
  } else if (id === 'reverse-array') {
    expect(lastFrame.state).toEqual([...input.array].reverse());
  } else if (id === 'sorted-squares') {
    const expected = input.array.map((x) => x * x).sort((a, b) => a - b);
    expect(res.outputArray).toEqual(expected);
  } else if (id === 'remove-duplicates-sorted-array') {
    const unique = [];
    for (const x of input.array) {
      if (unique.length === 0 || unique[unique.length - 1] !== x) unique.push(x);
    }
    expect(res.logicalLength).toBe(unique.length);
    expect(res.outputArray).toEqual(unique);
    expect(lastFrame.state.slice(0, unique.length)).toEqual(unique);
  } else if (id === 'remove-element') {
    const kept = input.array.filter((x) => x !== input.target);
    expect(res.logicalLength).toBe(kept.length);
    expect(res.outputArray).toEqual(kept);
    expect(lastFrame.state.slice(0, kept.length)).toEqual(kept);
  } else if (id === 'move-zeroes') {
    const expected = [
      ...input.array.filter((x) => x !== 0),
      ...input.array.filter((x) => x === 0),
    ];
    expect(lastFrame.state).toEqual(expected);
  } else if (id === 'merge-two-sorted-arrays') {
    const expected = [...input.arrayA, ...input.arrayB].sort((a, b) => a - b);
    expect(res.outputArray).toEqual(expected);
  } else if (id === 'intersection-sorted-arrays') {
    const fA = countFreqMap(input.arrayA);
    const fB = countFreqMap(input.arrayB);
    const keys = [...fA.keys()].filter((k) => fB.has(k)).sort((a, b) => a - b);
    const expected = [];
    for (const k of keys) {
      const m = Math.min(fA.get(k), fB.get(k));
      for (let c = 0; c < m; c++) expected.push(k);
    }
    expect(res.outputArray).toEqual(expected);
  } else if (id === 'three-sum') {
    expect(res.triplets).toEqual(bruteThreeSum(input.array, input.target));
  } else if (id === 'four-sum') {
    expect(res.quadruplets).toEqual(bruteFourSum(input.array, input.target));
  } else if (id === 'dutch-national-flag') {
    expect(lastFrame.state).toEqual([...input.array].sort((a, b) => a - b));
  } else if (id === 'partition-array') {
    const b = res.partitionBoundary;
    expect(b).toBeGreaterThanOrEqual(0);
    expect(b).toBeLessThanOrEqual(input.array.length);
    for (let i = 0; i < b; i++) expect(lastFrame.state[i]).toBeLessThan(input.pivot);
    for (let i = b; i < lastFrame.state.length; i++) {
      expect(lastFrame.state[i]).toBeGreaterThanOrEqual(input.pivot);
    }
    assertSameMultiset(lastFrame.state, input.array, 'partition-array multiset');
  }
}

describe('Phase 02.2 Complete Two-Pointer Curriculum — Correctness, Oracles & Contracts', () => {
  it('registers all 14 Two-Pointer modules, 59 total C99 files, and valid template', () => {
    expect(ALL_TWO_POINTER_IDS).toHaveLength(14);
    expect(TWO_POINTER_CATALOGUE).toHaveLength(14);
    expect(TWO_POINTER_INDEX).toHaveLength(14);

    for (const entry of TWO_POINTER_CATALOGUE) {
      const adapter = adapters[entry.id];
      expect(adapter, `Missing adapter ${entry.id}`).toBeDefined();
      const v = validateAdapter(adapter);
      expect(v.valid, `${entry.id}: ${v.errors.join('; ')}`).toBe(true);
      for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
        expect(typeof adapter.code[lang]).toBe('string');
        expect(adapter.code[lang].length).toBeGreaterThan(20);
      }
      expect(searchRegistry(entry.name).some((r) => r.id === entry.id)).toBe(true);
    }

    const cDir = path.resolve(process.cwd(), 'implementations', 'c');
    const cFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
    expect(cFiles).toHaveLength(139);

    expect(validateAdapter(TEMPLATE_TWO_POINTER_ADAPTER).valid).toBe(true);
    expect(ADAPTER_REGISTRY[TEMPLATE_TWO_POINTER_ADAPTER.id]).toBeUndefined();
  });

  it('rejects invalid domains without silently mutating input', () => {
    const pSum = adapters['pair-with-target-sum'].validateInput({ array: [5, 1, 3], target: 6 });
    expect(pSum.valid).toBe(false);
    expect(pSum.requiresSortedAction).toBe(true);

    expect(adapters['container-with-most-water'].validateInput({ array: [3, -1, 4] }).valid).toBe(false);
    expect(adapters['trapping-rain-water'].validateInput({ array: [0, -2, 1] }).valid).toBe(false);
    expect(adapters['sorted-squares'].validateInput({ array: [-10000001, 0, 5] }).valid).toBe(false);
    expect(adapters['dutch-national-flag'].validateInput({ array: [0, 1, 3, 2] }).valid).toBe(false);
    expect(adapters['dutch-national-flag'].validateInput({ array: [0, -1, 2] }).valid).toBe(false);
    expect(adapters['three-sum'].validateInput({ array: new Array(21).fill(0), target: 0 }).valid).toBe(false);
    expect(adapters['four-sum'].validateInput({ array: new Array(15).fill(0), target: 0 }).valid).toBe(false);

    const dualUnsorted = adapters['merge-two-sorted-arrays'].validateInput({
      arrayA: [5, 2, 8],
      arrayB: [1, 3],
    });
    expect(dualUnsorted.valid).toBe(false);
    expect(dualUnsorted.requiresSortedAction).toBe(true);
  });

  it.each(ALL_TWO_POINTER_IDS)(
    'verifies oracles, immutability, zero-cost presentation frames, codeLines bounds, and playback for %s',
    (id) => {
      const adapter = adapters[id];
      const cases = buildTestCases(id);
      expect(cases.length).toBeGreaterThanOrEqual(6);

      const codeLineCounts = Object.fromEntries(
        ['c', 'cpp', 'javascript', 'python', 'java'].map((lang) => [
          lang,
          adapter.code[lang].split(/\r?\n/).length,
        ])
      );

      for (const { label, input } of cases) {
        const snapshot = input.array
          ? [...input.array]
          : { arrayA: [...input.arrayA], arrayB: [...input.arrayB] };

        const validation = adapter.validateInput(input);
        expect(validation.valid, `${id} [${label}] unexpected invalid: ${validation.error}`).toBe(true);

        const rawFrames = adapter.generateFrames(input);
        if (input.array) expect(input.array).toEqual(snapshot);
        else {
          expect(input.arrayA).toEqual(snapshot.arrayA);
          expect(input.arrayB).toEqual(snapshot.arrayB);
        }

        const frames = validateFrames(rawFrames);
        const sem = validateFrameSemantics(frames);
        expect(sem.valid, `${id} [${label}] semantic errors: ${sem.errors.join('; ')}`).toBe(true);
        expect(frames.length).toBeLessThanOrEqual(5000);

        for (let i = 0; i < frames.length; i++) {
          const f = frames[i];
          const cls = f.metadata?.codeLines;
          if (cls) {
            for (const [lang, maxLines] of Object.entries(codeLineCounts)) {
              const line = cls[lang];
              if (line !== null && line !== undefined) {
                expect(line, `${id} frame ${i} ${lang} line ${line}`).toBeGreaterThanOrEqual(1);
                expect(line, `${id} frame ${i} ${lang} line ${line}`).toBeLessThanOrEqual(maxLines);
              }
            }
          }
          if (i > 0 && PRESENTATION_OPS.has(f.operationType)) {
            const prev = frames[i - 1].stats;
            expect(f.stats.comparisons).toBe(prev.comparisons);
            expect(f.stats.swaps).toBe(prev.swaps);
            expect(f.stats.reads).toBe(prev.reads);
            expect(f.stats.writes).toBe(prev.writes);
          }
        }

        const lastFrame = frames[frames.length - 1];
        verifyOracleForAlgorithm(id, input, lastFrame);

        const engine = new VisualizationEngine();
        const loadRes = engine.loadAdapter(adapter, input);
        expect(loadRes.success, `${id} [${label}] engine load: ${loadRes.error}`).toBe(true);
        const targetStep = Math.floor(frames.length / 2);
        engine.goToStep(targetStep);
        expect(engine.getState().currentFrame.state).toEqual(frames[targetStep].state);
        engine.prevStep();
        if (targetStep > 0) {
          expect(engine.getState().currentFrame.state).toEqual(frames[targetStep - 1].state);
        }
        engine.goToStep(frames.length - 1);
        expect(engine.getState().currentFrame.state).toEqual(lastFrame.state);
      }
    }
  );

  it('tracks preprocessing sort stats separately from search stats on three-sum & four-sum and preserves reverse-array identity tags', () => {
    const unsorted3SumFrames = adapters['three-sum'].generateFrames({
      array: [2, -1, 0, 1, -1, -4],
      target: 0,
    });
    const sortFrames = unsorted3SumFrames.filter((f) => f.operationType === OperationType.SORT_STEP);
    expect(sortFrames.length).toBeGreaterThan(0);
    for (const f of sortFrames) {
      expect(f.stats.comparisons).toBe(0);
      expect(f.stats.swaps).toBe(0);
      expect(f.stats.custom.preprocessingComparisons).toBeGreaterThan(0);
    }

    const revFrames = adapters['reverse-array'].generateFrames({ array: [20, 5, 20, 9] });
    const revFirst = revFrames[0];
    const revLast = revFrames[revFrames.length - 1];
    expect(revFirst.metadata.elementTags).toEqual(['A', '', 'B', '']);
    expect(revLast.metadata.elementTags).toEqual(['', 'B', '', 'A']);
  });

  const EXPECTED_DEFAULT_COUNTS = [
    ['pair-with-target-sum', { comparisons: 3, swaps: 0, reads: 6, writes: 0, pointerAdvances: 2, sumEvaluations: 3, duplicatesSkipped: 0, matchesFound: 1 }],
    ['container-with-most-water', { comparisons: 16, swaps: 0, reads: 16, writes: 0, areaEvaluations: 8, pointerAdvances: 8, maxArea: 49 }],
    ['trapping-rain-water', { comparisons: 22, swaps: 0, reads: 22, writes: 0, waterSteps: 11, pointerAdvances: 11, waterAccumulated: 6 }],
    ['reverse-array', { comparisons: 0, swaps: 3, reads: 6, writes: 6, pointerAdvances: 6 }],
    ['sorted-squares', { comparisons: 6, swaps: 0, reads: 12, writes: 6, pointerAdvances: 6 }],
    ['remove-duplicates-sorted-array', { comparisons: 8, swaps: 0, reads: 16, writes: 4, compactionWrites: 4, pointerAdvances: 12, logicalLength: 5 }],
    ['remove-element', { comparisons: 7, swaps: 0, reads: 7, writes: 4, compactionWrites: 4, pointerAdvances: 11, logicalLength: 4 }],
    ['move-zeroes', { comparisons: 7, swaps: 0, reads: 7, writes: 7, compactionWrites: 4, zeroFills: 3, pointerAdvances: 14, logicalLength: 4 }],
    ['merge-two-sorted-arrays', { comparisons: 7, swaps: 0, reads: 16, writes: 9, pointerAdvances: 9, logicalLength: 9 }],
    ['intersection-sorted-arrays', { comparisons: 14, swaps: 0, reads: 16, writes: 4, pointerAdvances: 12, matchesFound: 4, matchesRecorded: 4 }],
    ['three-sum', { comparisons: 8, swaps: 0, reads: 21, writes: 0, sumEvaluations: 7, matchesFound: 2, matchesRecorded: 2, duplicatesSkipped: 1, pointerAdvances: 10, preprocessingSwaps: 8, preprocessingComparisons: 12, preprocessingReads: 17, preprocessingWrites: 13 }],
    ['four-sum', { comparisons: 9, swaps: 0, reads: 28, writes: 0, sumEvaluations: 7, matchesFound: 3, matchesRecorded: 3, duplicatesSkipped: 2, pointerAdvances: 12, preprocessingSwaps: 8, preprocessingComparisons: 10, preprocessingReads: 15, preprocessingWrites: 13 }],
    ['dutch-national-flag', { comparisons: 15, swaps: 3, reads: 9, writes: 6, partitionSwaps: 3, pointerAdvances: 12, partitionBoundary: 3 }],
    ['partition-array', { comparisons: 8, swaps: 4, reads: 8, writes: 8, partitionSwaps: 4, pointerAdvances: 12, partitionBoundary: 4 }],
  ];

  it.each(EXPECTED_DEFAULT_COUNTS)(
    'verifies exact default execution metrics for %s',
    (id, expected) => {
      const adapter = adapters[id];
      const frames = adapter.generateFrames(adapter.defaultInput);
      const last = frames[frames.length - 1].stats;
      for (const [k, v] of Object.entries(expected)) {
        if (k in last) expect(last[k], `${id}.${k}`).toBe(v);
        else expect(last.custom?.[k], `${id}.custom.${k}`).toBe(v);
      }
    }
  );

  it('executes all comparable cohorts cleanly in twoPointerComparisonLab', async () => {
    for (const group of COMPARABLE_TWO_POINTER_GROUPS) {
      const res = await runComparableTwoPointerCohort(group.id);
      expect(res.rows.length).toBe(group.algorithmIds.length);
      for (const row of res.rows) {
        expect(row.valid).toBe(true);
        expect(row.frameCount).toBeGreaterThan(0);
      }
    }
  });
});
