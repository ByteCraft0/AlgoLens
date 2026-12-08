import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  loadAllSearchingAdapters,
  ALL_SEARCHING_IDS,
} from '../algorithms/searching/lazySearchingLoader.js';
import {
  getSearchingCatalogue,
  SearchingImplementationStatus,
} from '../algorithms/searching/searchingCatalogue.js';
import { SEARCHING_ADAPTER_TEMPLATE_SPEC } from '../algorithms/searching/SEARCHING_ADAPTER_TEMPLATE.js';
import { ADAPTER_REGISTRY } from '../algorithms/registry.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { OperationType } from '../engine/types.js';
import {
  validateAdapter,
  validateFrames,
  validateFrameSemantics,
  MAX_EXECUTION_FRAMES,
} from '../engine/frameValidator.js';
import {
  SearchResultType,
  isNearlySortedArray,
  isRotatedSortedArray,
} from '../engine/searchingContract.js';
import { createSeededGenerator } from '../algorithms/sorting/sortingAdapterHelpers.js';

function oracleExactMatch(arr, target) {
  return arr.indexOf(target);
}
function oracleFirstOccurrence(arr, target) {
  return arr.indexOf(target);
}
function oracleLastOccurrence(arr, target) {
  return arr.lastIndexOf(target);
}
function oracleLowerBound(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] >= target) return i;
  }
  return arr.length;
}
function oracleUpperBound(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > target) return i;
  }
  return arr.length;
}
function oracleMatrixSearch(matrix, target) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === target) return { found: true, row: r, column: c };
    }
  }
  return { found: false, row: null, column: null };
}

const PRESENTATION_ONLY_OPS = new Set([
  OperationType.INIT,
  OperationType.FOUND,
  OperationType.NOT_FOUND,
  OperationType.BOUNDARY_FOUND,
  OperationType.CALL,
  OperationType.RETURN,
]);

function assertValidFramesAndBounds(adapter, input) {
  const check = adapter.validateInput(input);
  expect(check.isValid, `${adapter.id} rejected valid input: ${check.error}`).toBe(true);
  const raw1 = adapter.generateFrames(check.sanitizedInput);
  const raw2 = adapter.generateFrames(check.sanitizedInput);
  expect(raw1.length).toBeGreaterThanOrEqual(2);
  expect(raw1.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);

  const frames1 = validateFrames(raw1);
  const frames2 = validateFrames(raw2);
  expect(frames1).toEqual(frames2); // Determinism

  const sem = validateFrameSemantics(frames1);
  expect(sem.valid, `${adapter.id} semantic errors: ${sem.errors.join('; ')}`).toBe(true);

  const lineCounts = {
    c: adapter.code.c.split('\n').length,
    cpp: adapter.code.cpp.split('\n').length,
    javascript: adapter.code.javascript.split('\n').length,
    python: adapter.code.python.split('\n').length,
    java: adapter.code.java.split('\n').length,
  };

  const isMatrix = Boolean(adapter.inputConstraints?.requiresMatrix);
  const n = isMatrix ? 0 : Array.isArray(check.sanitizedInput.array) ? check.sanitizedInput.array.length : 0;

  for (let i = 0; i < frames1.length; i++) {
    const frame = frames1[i];
    expect(Object.isFrozen(frame)).toBe(true);
    if (frame.codeLine !== null) {
      expect(frame.codeLine).toBeGreaterThanOrEqual(1);
      expect(frame.codeLine).toBeLessThanOrEqual(lineCounts.javascript);
    }
    if (frame.metadata?.codeLines) {
      for (const [lang, ln] of Object.entries(frame.metadata.codeLines)) {
        if (ln !== null && ln !== undefined) {
          expect(ln).toBeGreaterThanOrEqual(1);
          expect(ln, `${adapter.id} ${lang} line ${ln} > ${lineCounts[lang]}`).toBeLessThanOrEqual(
            lineCounts[lang]
          );
        }
      }
    }

    // Presentation-only frames must not fabricate extra algorithm comparisons or array reads
    if (i > 0 && PRESENTATION_ONLY_OPS.has(frame.operationType)) {
      const prev = frames1[i - 1];
      expect(frame.stats.comparisons).toBe(prev.stats.comparisons);
      expect(frame.stats.reads).toBe(prev.stats.reads);
    }

    if (!isMatrix) {
      for (const idxList of [
        frame.activeIds,
        frame.comparisonIds,
        frame.modifiedIds,
        frame.finalizedIds,
        frame.candidateIds,
      ]) {
        for (const idx of idxList) {
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(n);
        }
      }
      const srMeta = frame.metadata?.search;
      if (srMeta?.pointers) {
        for (const ptr of srMeta.pointers) {
          expect(ptr.index).toBeGreaterThanOrEqual(0);
          expect(ptr.index).toBeLessThan(n);
        }
      }
    } else {
      const matMeta = frame.metadata?.matrix;
      if (matMeta && matMeta.activeRow !== null && matMeta.activeRow !== undefined) {
        expect(matMeta.activeRow).toBeGreaterThanOrEqual(0);
        expect(matMeta.activeRow).toBeLessThan(matMeta.rows);
      }
      if (matMeta && matMeta.activeCol !== null && matMeta.activeCol !== undefined) {
        expect(matMeta.activeCol).toBeGreaterThanOrEqual(0);
        expect(matMeta.activeCol).toBeLessThan(matMeta.cols);
      }
    }
  }

  return frames1;
}

function buildCasesForAlgorithm(id) {
  if (id === 'sorted-matrix-search') {
    const mat10 = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: 10 }, (_, c) => r * 12 + c * 2 - 20)
    );
    const rect3x5 = [
      [2, 6, 11, 18, 25],
      [5, 9, 14, 21, 30],
      [12, 16, 22, 28, 36],
    ];
    return [
      { label: 'empty matrix', input: { matrix: [], target: 5 } },
      { label: '1x1 hit', input: { matrix: [[7]], target: 7 } },
      { label: '1x1 miss', input: { matrix: [[7]], target: 3 } },
      { label: '1x5 row hit', input: { matrix: [[1, 3, 5, 7, 9]], target: 7 } },
      { label: '1x5 row miss', input: { matrix: [[1, 3, 5, 7, 9]], target: 4 } },
      { label: '5x1 col hit', input: { matrix: [[2], [4], [6], [8], [10]], target: 8 } },
      { label: '3x5 rect center', input: { matrix: rect3x5, target: 14 } },
      { label: '3x5 bottom-left', input: { matrix: rect3x5, target: 12 } },
      { label: '3x5 top-left', input: { matrix: rect3x5, target: 2 } },
      { label: '3x5 below-min miss', input: { matrix: rect3x5, target: -5 } },
      { label: '3x5 above-max miss', input: { matrix: rect3x5, target: 99 } },
      {
        label: 'negative values',
        input: {
          matrix: [
            [-30, -20, -10],
            [-25, -15, -5],
            [-12, 0, 10],
          ],
          target: -15,
        },
      },
      { label: 'max 10x10 hit', input: { matrix: mat10, target: mat10[8][3] } },
      { label: 'max 10x10 miss', input: { matrix: mat10, target: 999 } },
    ];
  }

  const sortedBase = [3, 9, 14, 21, 27, 34, 42, 56, 68, 81];
  const dupes = [2, 5, 5, 5, 8, 12, 12, 18, 25];
  const allEqual = [7, 7, 7, 7, 7, 7];
  const negatives = [-40, -22, -7, 0, 5, 19, 33];
  const maxSorted = Array.from({ length: 50 }, (_, i) => i * 3 - 40);

  if (id === 'linear-search' || id === 'sentinel-linear-search') {
    const cases = [
      { label: 'empty', input: { array: [], target: 10 } },
      { label: 'singleton hit', input: { array: [42], target: 42 } },
      { label: 'singleton miss', input: { array: [42], target: 7 } },
      { label: 'two-elem first', input: { array: [20, 10], target: 20 } },
      { label: 'two-elem second', input: { array: [20, 10], target: 10 } },
      { label: 'two-elem miss', input: { array: [20, 10], target: 15 } },
      { label: 'unsorted miss high', input: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: 99 } },
      { label: 'unsorted miss low', input: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: -5 } },
      { label: 'unsorted duplicates', input: { array: [15, 8, 15, 23, 8, 42, 15], target: 15 } },
      { label: 'all-equal hit', input: { array: allEqual, target: 7 } },
      { label: 'all-equal miss', input: { array: allEqual, target: 3 } },
      { label: 'negatives hit', input: { array: [-18, 42, -5, 0, 17, -30, 9], target: -30 } },
      {
        label: 'max n=50 unsorted',
        input: { array: Array.from({ length: 50 }, (_, i) => ((i * 17) % 50) - 20), target: 12 },
      },
      { label: 'max n=50 miss', input: { array: maxSorted, target: 999 } },
    ];
    sortedBase.forEach((val, idx) => {
      cases.push({ label: `pos ${idx}`, input: { array: [24, 11, 45, 8, 37, 19, 52, 14, 90, 3], target: [24, 11, 45, 8, 37, 19, 52, 14, 90, 3][idx] } });
    });
    for (const seed of [42, 1337, 2026]) {
      const rng = createSeededGenerator(seed);
      const randArr = Array.from({ length: 20 }, () => Math.floor(rng() * 100) - 50);
      cases.push({ label: `seed ${seed} hit`, input: { array: randArr, target: randArr[13] } });
      cases.push({ label: `seed ${seed} last`, input: { array: randArr, target: randArr[19] } });
      cases.push({ label: `seed ${seed} miss`, input: { array: randArr, target: 500 } });
    }
    return cases;
  }

  if (id === 'rotated-array-search') {
    const cases = [
      { label: 'empty', input: { array: [], target: 10 } },
      { label: 'singleton hit', input: { array: [42], target: 42 } },
      { label: 'singleton miss', input: { array: [42], target: 7 } },
      { label: 'two-elem rotated hit 0', input: { array: [20, 10], target: 20 } },
      { label: 'two-elem rotated hit 1', input: { array: [20, 10], target: 10 } },
      { label: 'two-elem miss', input: { array: [20, 10], target: 15 } },
      { label: 'ambiguous dupes 1', input: { array: [2, 5, 6, 0, 0, 1, 2], target: 0 } },
      { label: 'ambiguous dupes 2', input: { array: [1, 0, 1, 1, 1], target: 0 } },
      { label: 'ambiguous dupes miss', input: { array: [2, 5, 6, 0, 0, 1, 2], target: 3 } },
      { label: 'all-equal hit', input: { array: [3, 3, 3, 3, 3, 3], target: 3 } },
      { label: 'all-equal miss', input: { array: [3, 3, 3, 3, 3, 3], target: 5 } },
      { label: 'negatives rotated', input: { array: [5, 19, 33, -40, -22, -7, 0], target: -22 } },
      { label: 'max n=50 rotated hit', input: { array: [...maxSorted.slice(19), ...maxSorted.slice(0, 19)], target: maxSorted[5] } },
      { label: 'max n=50 rotated miss', input: { array: [...maxSorted.slice(19), ...maxSorted.slice(0, 19)], target: 999 } },
    ];
    for (let rot = 0; rot < sortedBase.length; rot++) {
      const rotated = [...sortedBase.slice(rot), ...sortedBase.slice(0, rot)];
      cases.push({ label: `rot=${rot} hit min`, input: { array: rotated, target: 3 } });
      cases.push({ label: `rot=${rot} hit max`, input: { array: rotated, target: 81 } });
      cases.push({ label: `rot=${rot} miss`, input: { array: rotated, target: 40 } });
    }
    for (const seed of [42, 1337, 2026]) {
      const rng = createSeededGenerator(seed);
      const base = Array.from({ length: 18 }, () => Math.floor(rng() * 100) - 40).sort((a, b) => a - b);
      const r = (seed % 15) + 1;
      const rotated = [...base.slice(r), ...base.slice(0, r)];
      cases.push({ label: `seed ${seed} hit`, input: { array: rotated, target: base[4] } });
      cases.push({ label: `seed ${seed} miss`, input: { array: rotated, target: 500 } });
    }
    return cases;
  }

  if (id === 'nearly-sorted-array-search') {
    const nearly = [10, 3, 40, 20, 50, 80, 70];
    const cases = [
      { label: 'empty', input: { array: [], target: 10 } },
      { label: 'singleton hit', input: { array: [42], target: 42 } },
      { label: 'singleton miss', input: { array: [42], target: 7 } },
      { label: 'two-elem swapped left', input: { array: [20, 10], target: 20 } },
      { label: 'two-elem swapped right', input: { array: [20, 10], target: 10 } },
      { label: 'two-elem miss', input: { array: [20, 10], target: 15 } },
      { label: 'miss mid', input: { array: nearly, target: 35 } },
      { label: 'below min', input: { array: nearly, target: -5 } },
      { label: 'above max', input: { array: nearly, target: 999 } },
      { label: 'negatives nearly', input: { array: [-10, -20, 0, 15, 10, 30], target: -20 } },
      { label: 'duplicates nearly hit', input: { array: [10, 20, 10, 20, 30], target: 10 } },
      { label: 'duplicates nearly 2', input: { array: [10, 10, 20, 10], target: 20 } },
      { label: 'all-equal hit', input: { array: allEqual, target: 7 } },
      { label: 'all-equal miss', input: { array: allEqual, target: 9 } },
      { label: 'max n=50 sorted end', input: { array: maxSorted, target: maxSorted[49] } },
      { label: 'max n=50 miss', input: { array: maxSorted, target: 999 } },
    ];
    nearly.forEach((val, idx) => {
      cases.push({ label: `nearly pos ${idx}`, input: { array: nearly, target: val } });
    });
    for (const seed of [42, 1337, 2026]) {
      const rng = createSeededGenerator(seed);
      const base = Array.from({ length: 20 }, () => Math.floor(rng() * 100) - 40).sort((a, b) => a - b);
      for (let i = 0; i + 1 < base.length; i += 2) {
        if (rng() > 0.4) [base[i], base[i + 1]] = [base[i + 1], base[i]];
      }
      cases.push({ label: `seed ${seed} hit`, input: { array: base, target: base[7] } });
      cases.push({ label: `seed ${seed} miss`, input: { array: base, target: 500 } });
    }
    return cases;
  }

  // Remaining 15 sorted 1D algorithms
  const cases = [
    { label: 'empty', input: { array: [], target: 10 } },
    { label: 'singleton hit', input: { array: [42], target: 42 } },
    { label: 'singleton miss low', input: { array: [42], target: 7 } },
    { label: 'singleton miss high', input: { array: [42], target: 99 } },
    { label: 'two-elem hit 0', input: { array: [10, 20], target: 10 } },
    { label: 'two-elem hit 1', input: { array: [10, 20], target: 20 } },
    { label: 'two-elem below', input: { array: [10, 20], target: 5 } },
    { label: 'two-elem between', input: { array: [10, 20], target: 15 } },
    { label: 'two-elem above', input: { array: [10, 20], target: 25 } },
    { label: 'miss below range', input: { array: sortedBase, target: -10 } },
    { label: 'miss inside range', input: { array: sortedBase, target: 35 } },
    { label: 'miss above range', input: { array: sortedBase, target: 999 } },
    { label: 'duplicates run 5', input: { array: dupes, target: 5 } },
    { label: 'duplicates run 12', input: { array: dupes, target: 12 } },
    { label: 'duplicates below', input: { array: dupes, target: 1 } },
    { label: 'duplicates above', input: { array: dupes, target: 50 } },
    { label: 'all-equal hit', input: { array: allEqual, target: 7 } },
    { label: 'all-equal miss low', input: { array: allEqual, target: 2 } },
    { label: 'all-equal miss high', input: { array: allEqual, target: 9 } },
    { label: 'negatives head', input: { array: negatives, target: -40 } },
    { label: 'negatives zero', input: { array: negatives, target: 0 } },
    { label: 'negatives miss', input: { array: negatives, target: -10 } },
    { label: 'max n=50 head', input: { array: maxSorted, target: maxSorted[0] } },
    { label: 'max n=50 mid', input: { array: maxSorted, target: maxSorted[25] } },
    { label: 'max n=50 tail', input: { array: maxSorted, target: maxSorted[49] } },
    { label: 'max n=50 miss', input: { array: maxSorted, target: 999 } },
  ];

  sortedBase.forEach((val, idx) => {
    cases.push({ label: `sortedBase[${idx}]`, input: { array: sortedBase, target: val } });
  });

  if (id === 'jump-search' || id === 'block-search') {
    for (const bs of [1, 3, 5]) {
      cases.push({ label: `blockSize=${bs} tail`, input: { array: sortedBase, target: 81, blockSize: bs } });
      cases.push({ label: `blockSize=${bs} miss`, input: { array: sortedBase, target: 50, blockSize: bs } });
    }
  }
  if (id === 'galloping-search') {
    for (const hint of [0, 4, 9]) {
      for (const target of [3, 27, 81, 50]) {
        cases.push({
          label: `startHint=${hint} t=${target}`,
          input: { array: sortedBase, target, startHint: hint },
        });
      }
    }
  }

  for (const seed of [42, 1337, 2026]) {
    const rng = createSeededGenerator(seed);
    const randArr = Array.from({ length: 23 }, () => Math.floor(rng() * 120) - 40).sort(
      (a, b) => a - b
    );
    cases.push({ label: `seed ${seed} head`, input: { array: randArr, target: randArr[0] } });
    cases.push({ label: `seed ${seed} mid`, input: { array: randArr, target: randArr[11] } });
    cases.push({ label: `seed ${seed} tail`, input: { array: randArr, target: randArr[22] } });
    cases.push({ label: `seed ${seed} miss`, input: { array: randArr, target: 500 } });
  }
  return cases;
}

describe('Phase 02.1 Complete Searching Curriculum — Correctness, Oracles & Frame Contracts', () => {
  let adapters = {};

  beforeAll(async () => {
    adapters = await loadAllSearchingAdapters();
  });

  it('registers all 20 searching modules in catalogue with matching canonical C99 files', () => {
    const catalogue = getSearchingCatalogue();
    expect(catalogue).toHaveLength(20);
    expect(ALL_SEARCHING_IDS).toHaveLength(20);
    for (const entry of catalogue) {
      expect(entry.status).toBe(SearchingImplementationStatus.AVAILABLE);
      expect(adapters[entry.id]).toBeDefined();
      const v = validateAdapter(adapters[entry.id]);
      expect(v.valid, `${entry.id}: ${v.errors.join('; ')}`).toBe(true);
      for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
        expect(typeof adapters[entry.id].code[lang]).toBe('string');
        expect(adapters[entry.id].code[lang].length).toBeGreaterThan(20);
      }
    }

    const cDir = path.resolve(process.cwd(), 'implementations', 'c');
    const cFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
    expect(cFiles).toHaveLength(184);

    const templateValidation = validateAdapter(SEARCHING_ADAPTER_TEMPLATE_SPEC);
    expect(templateValidation.valid).toBe(true);
    expect(ADAPTER_REGISTRY[SEARCHING_ADAPTER_TEMPLATE_SPEC.id]).toBeUndefined();
  });

  it.each(ALL_SEARCHING_IDS)(
    'verifies correctness, oracles, bounds, immutability, and reversible playback for %s',
    (id) => {
      const adapter = adapters[id];
      const cases = buildCasesForAlgorithm(id);
      expect(cases.length).toBeGreaterThanOrEqual(14);

      for (const { label, input } of cases) {
        const snapshot = input.array ? [...input.array] : input.matrix.map((r) => [...r]);
        const frames = assertValidFramesAndBounds(adapter, input);
        expect(input.array || input.matrix).toEqual(snapshot);

        const lastFrame = frames[frames.length - 1];
        const sr = lastFrame.metadata?.searchResult;
        expect(sr, `${id} [${label}] missing searchResult`).toBeDefined();

        if (id === 'sorted-matrix-search') {
          const exp = oracleMatrixSearch(input.matrix, input.target);
          expect(sr.found, `${id} [${label}]`).toBe(exp.found);
          expect(sr.row, `${id} [${label}]`).toBe(exp.row);
          expect(sr.column, `${id} [${label}]`).toBe(exp.column);
        } else if (id === 'first-occurrence-search') {
          const exp = oracleFirstOccurrence(input.array, input.target);
          expect(sr.index, `${id} [${label}]`).toBe(exp >= 0 ? exp : null);
          expect(sr.found, `${id} [${label}]`).toBe(exp >= 0);
        } else if (id === 'last-occurrence-search') {
          const exp = oracleLastOccurrence(input.array, input.target);
          expect(sr.index, `${id} [${label}]`).toBe(exp >= 0 ? exp : null);
          expect(sr.found, `${id} [${label}]`).toBe(exp >= 0);
        } else if (id === 'lower-bound') {
          const exp = oracleLowerBound(input.array, input.target);
          expect(sr.resultType, `${id} [${label}]`).toBe(SearchResultType.INSERTION_BOUNDARY);
          expect(sr.status, `${id} [${label}]`).toBe('boundary-found');
          expect(sr.insertionIndex, `${id} [${label}]`).toBe(exp);
        } else if (id === 'upper-bound') {
          const exp = oracleUpperBound(input.array, input.target);
          expect(sr.resultType, `${id} [${label}]`).toBe(SearchResultType.INSERTION_BOUNDARY);
          expect(sr.status, `${id} [${label}]`).toBe('boundary-found');
          expect(sr.insertionIndex, `${id} [${label}]`).toBe(exp);
        } else {
          const exp = oracleExactMatch(input.array, input.target);
          if (exp === -1) {
            expect(sr.found, `${id} [${label}]`).toBe(false);
            expect(sr.index, `${id} [${label}]`).toBeNull();
            expect(sr.status, `${id} [${label}]`).toBe('not-found');
          } else {
            expect(sr.found, `${id} [${label}]`).toBe(true);
            expect(sr.status, `${id} [${label}]`).toBe('found');
            expect(sr.index, `${id} [${label}]`).toBeGreaterThanOrEqual(0);
            expect(sr.index, `${id} [${label}]`).toBeLessThan(input.array.length);
            expect(input.array[sr.index], `${id} [${label}]`).toBe(input.target);
          }
        }
      }

      // Verify reversible forward/backward playback via VisualizationEngine on defaultInput
      const engine = new VisualizationEngine();
      const loadRes = engine.loadAdapter(adapter, adapter.defaultInput);
      expect(loadRes.success).toBe(true);
      const total = engine.getState().totalSteps;
      for (let s = 1; s < total; s++) {
        engine.nextStep();
      }
      expect(engine.getState().stepIndex).toBe(total - 1);
      const endFrame = engine.getState().currentFrame;
      for (let s = total - 1; s > 0; s--) {
        engine.prevStep();
      }
      expect(engine.getState().stepIndex).toBe(0);
      engine.goToStep(total - 1);
      expect(engine.getState().currentFrame).toEqual(endFrame);
      engine.destroy();
    }
  );

  it.each([
    {
      label: 'unsorted input triggers requiresSortedAction on binary search',
      id: 'binary-search-iterative',
      input: { array: [5, 2, 8], target: 2 },
      expectSortAction: true,
    },
    {
      label: 'unsorted input triggers requiresSortedAction on lower bound',
      id: 'lower-bound',
      input: { array: [10, 3, 5], target: 5 },
      expectSortAction: true,
    },
    {
      label: 'non-integer array element rejected',
      id: 'linear-search',
      input: { array: [1, 2.5], target: 1 },
    },
    {
      label: 'NaN target rejected',
      id: 'linear-search',
      input: { array: [1, 2], target: Number.NaN },
    },
    {
      label: 'exceeding max size (51) rejected',
      id: 'linear-search',
      input: { array: Array(51).fill(1), target: 1 },
    },
    {
      label: 'invalid blockSize (0) rejected on jump-search',
      id: 'jump-search',
      input: { array: [1, 2, 3], target: 2, blockSize: 0 },
    },
    {
      label: 'out-of-range startHint rejected on galloping-search',
      id: 'galloping-search',
      input: { array: [1, 2, 3], target: 2, startHint: 5 },
    },
    {
      label: 'invalid non-rotated array rejected on rotated-array-search',
      id: 'rotated-array-search',
      input: { array: [30, 10, 40, 20], target: 10 },
    },
    {
      label: '2-displaced array rejected on nearly-sorted-array-search',
      id: 'nearly-sorted-array-search',
      input: { array: [30, 20, 10], target: 10 },
    },
    {
      label: 'ambiguous duplicate 2-displaced [10,10,5] rejected on nearly-sorted-array-search',
      id: 'nearly-sorted-array-search',
      input: { array: [10, 10, 5], target: 5 },
    },
    {
      label: 'ragged matrix rejected on sorted-matrix-search',
      id: 'sorted-matrix-search',
      input: { matrix: [[1, 2], [3]], target: 2 },
    },
    {
      label: 'unsorted row matrix rejected on sorted-matrix-search',
      id: 'sorted-matrix-search',
      input: { matrix: [[5, 2], [6, 8]], target: 2 },
    },
    {
      label: 'unsorted column matrix rejected on sorted-matrix-search',
      id: 'sorted-matrix-search',
      input: { matrix: [[1, 8], [3, 5]], target: 3 },
    },
    {
      label: 'matrix exceeding 10 rows rejected on sorted-matrix-search',
      id: 'sorted-matrix-search',
      input: { matrix: Array(11).fill([1, 2]), target: 1 },
    },
  ])('rejects invalid input domain cleanly: $label', ({ id, input, expectSortAction }) => {
    expect(isRotatedSortedArray([34, 42, 3, 9, 14])).toBe(true);
    expect(isNearlySortedArray([10, 20, 10, 20])).toBe(true);
    const res = adapters[id].validateInput(input);
    expect(res.isValid).toBe(false);
    if (expectSortAction) {
      expect(res.requiresSortedAction).toBe(true);
    }
  });

  // Independently derived operation counts across ALL 20 searching algorithms on their defaultInput
  const EXPECTED_DEFAULT_OP_COUNTS = [
    ['linear-search', { probes: 5, targetComparisons: 5, reads: 5, iterations: 5 }],
    ['sentinel-linear-search', { probes: 5, targetComparisons: 5, sentinelWrites: 2, iterations: 5 }],
    ['binary-search-iterative', { probes: 4, targetComparisons: 4, iterations: 4, rangeReductions: 3 }],
    ['binary-search-recursive', { probes: 1, targetComparisons: 1, recursiveCalls: 1, maxRecursionDepth: 0 }],
    ['jump-search', { blockJumps: 2, probes: 5, targetComparisons: 5 }],
    ['interpolation-search', { probes: 1, targetComparisons: 3, iterations: 1 }],
    ['exponential-search', { probes: 8, targetComparisons: 8, iterations: 8 }],
    ['fibonacci-search', { probes: 4, targetComparisons: 4, iterations: 4 }],
    ['ternary-search', { probes: 1, targetComparisons: 1, iterations: 1 }],
    ['uniform-binary-search', { probes: 4, targetComparisons: 4, iterations: 4, rangeReductions: 3 }],
    ['meta-binary-search', { probes: 7, targetComparisons: 7, bitwiseDecisions: 4 }],
    ['galloping-search', { probes: 4, targetComparisons: 4, iterations: 4 }],
    ['block-search', { indexTableConstructionOps: 4, indexTableComparisons: 2, probes: 4, targetComparisons: 4 }],
    ['first-occurrence-search', { candidateUpdates: 1, probes: 3, targetComparisons: 3 }],
    ['last-occurrence-search', { candidateUpdates: 3, probes: 4, targetComparisons: 4 }],
    ['lower-bound', { candidateUpdates: 3, probes: 4, targetComparisons: 4 }],
    ['upper-bound', { candidateUpdates: 1, probes: 3, targetComparisons: 3 }],
    ['rotated-array-search', { probes: 2, targetComparisons: 4, rangeReductions: 1 }],
    ['nearly-sorted-array-search', { probes: 2, targetComparisons: 2, iterations: 1 }],
    ['sorted-matrix-search', { probes: 5, targetComparisons: 5, matrixColMoves: 2, matrixRowMoves: 2 }],
  ];

  it.each(EXPECTED_DEFAULT_OP_COUNTS)(
    'verifies independently derived operation counts on default input for %s',
    (id, expected) => {
      const adapter = adapters[id];
      const frames = assertValidFramesAndBounds(adapter, adapter.defaultInput);
      const lastFrame = frames[frames.length - 1];
      const stats = lastFrame.stats;
      const custom = stats.custom || {};

      for (const [key, val] of Object.entries(expected)) {
        if (key === 'reads' || key === 'comparisons') {
          expect(stats[key], `${id}.stats.${key}`).toBe(val);
        } else {
          expect(custom[key], `${id}.stats.custom.${key}`).toBe(val);
        }
      }
    }
  );
});
