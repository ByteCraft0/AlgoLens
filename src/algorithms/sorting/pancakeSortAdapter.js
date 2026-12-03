/**
 * @file pancakeSortAdapter.js
 * Prefix-Reversal Pancake Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/pancake_sort.c?raw';
import cppSourceRaw from '../../../implementations/cpp/pancake_sort.cpp?raw';
import jsSourceRaw from '../../../implementations/javascript/pancake_sort.js?raw';
import pythonSourceRaw from '../../../implementations/python/pancake_sort.py?raw';
import javaSourceRaw from '../../../implementations/java/PancakeSort.java?raw';

const CODE_LINES = Object.freeze({
  init: { c: 28, cpp: 9, javascript: 1, python: 1, java: 9 },
  scanMax: { c: 20, cpp: 13, javascript: 11, python: 6, java: 12 },
  flipOne: { c: 32, cpp: 15, javascript: 13, python: 11, java: 14 },
  flipTwo: { c: 34, cpp: 16, javascript: 14, python: 12, java: 15 },
  complete: { c: 37, cpp: 19, javascript: 17, python: 13, java: 18 },
});

export const pancakeSortAdapter = {
  id: 'pancake-sort',
  canonicalCPath: 'implementations/c/pancake_sort.c',
  name: 'Pancake Sort',
  category: 'Sorting',
  categoryTags: [SortingCategoryTag.COMPARISON_BASED, SortingCategoryTag.IN_PLACE],
  dataStructureType: 'array',
  description:
    'Permutes elements strictly through prefix reversal operations flip(0..k), moving each next extremum first to index 0 and then to its sorted suffix slot.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: { arrayView: true, cellViewToggle: true, orderToggle: true },
  inputConstraints: { minSize: 0, uiMinSize: 2, maxSize: 50, minValue: -999, maxValue: 999, allowNegative: true, integersOnly: true },

  validateInput(input) { return validateConfiguredSortingInput(input, this.inputConstraints); },
  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const isDesc = order === 'desc';
    const tags = buildDuplicateTags(arr);
    const finalized = new Set();
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let prefixReversals = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      candidateIds = [],
      explanation,
      codeLines,
      reversalRange = null,
    }) => {
      const finalizedIds = Array.from(finalized).sort((a, b) => a - b);
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
        modifiedIds: [...modifiedIds],
        finalizedIds,
        candidateIds: [...candidateIds],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            prefixReversals,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          array: { displayMode: 'bars', reversalRange },
        },
      });
    };

    const flipPrefix = (k, codeLines, labelPrefix) => {
      prefixReversals += 1;
      let left = 0;
      let right = k;
      while (left < right) {
        [arr[left], arr[right]] = [arr[right], arr[left]];
        [tags[left], tags[right]] = [tags[right], tags[left]];
        swaps += 1;
        reads += 2;
        writes += 2;
        left += 1;
        right -= 1;
      }
      pushFrame({
        opType: OperationType.REVERSE,
        modifiedIds: makeRange(0, k),
        explanation: `${labelPrefix} flip(0..${k}) reversed prefix [${arr.slice(0, k + 1).join(', ')}].`,
        codeLines,
        reversalRange: { start: 0, end: k, label: `flip(0..${k})` },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Pancake Sort (${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      if (n === 1) finalized.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        explanation: `Pancake Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    for (let currSize = n; currSize > 1; currSize--) {
      let extIdx = 0;
      reads += 1;
      for (let i = 1; i < currSize; i++) {
        comparisons += 1;
        reads += 2;
        const isBetter = isDesc ? arr[i] < arr[extIdx] : arr[i] > arr[extIdx];
        if (isBetter) {
          extIdx = i;
        }
        pushFrame({
          opType: OperationType.COMPARE,
          activeIds: makeRange(0, currSize - 1),
          comparisonIds: [i, extIdx],
          candidateIds: [extIdx],
          explanation: `Scan [0..${currSize - 1}]: compare arr[${i}] (${arr[i]}${tags[i]}) vs candidate arr[${extIdx}] (${arr[extIdx]}${tags[extIdx]}).`,
          codeLines: CODE_LINES.scanMax,
        });
      }

      pushFrame({
        opType: OperationType.HIGHLIGHT,
        activeIds: makeRange(0, currSize - 1),
        candidateIds: [extIdx],
        explanation: `Found next ${isDesc ? 'minimum' : 'maximum'} in [0..${currSize - 1}]: arr[${extIdx}] = ${arr[extIdx]}${tags[extIdx]}.`,
        codeLines: CODE_LINES.scanMax,
      });

      if (extIdx !== currSize - 1) {
        if (extIdx > 0) {
          flipPrefix(extIdx, CODE_LINES.flipOne, 'Flip 1 (bring extremum to index 0):');
        }
        flipPrefix(currSize - 1, CODE_LINES.flipTwo, `Flip 2 (place at [${currSize - 1}]):`);
      }
      finalized.add(currSize - 1);
    }

    finalized.add(0);
    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `Pancake Sort Complete (${prefixReversals} prefix flips, ${swaps} swaps): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n^2)', average: 'O(n^2)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Performs at most 2(n - 1) prefix flips with O(n²) extremum scans.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Restricted-operation sorting algorithm allowed only to reverse contiguous prefixes arr[0..k].',
    howItWorks: ['Locate index maxIdx of maximum in unsorted prefix [0..currSize-1].', 'Flip(0..maxIdx) to bring extremum to index 0.', 'Flip(0..currSize-1) to deposit extremum at currSize-1.'],
    invariant: 'Suffix [currSize..n-1] holds sorted final extrema after every iteration.',
    stability: { isStable: false, explanation: 'Reversals invert equal-element relative order (e.g., flipping [2A, 2B, 1]).' },
    pseudocode: `PANCAKE-SORT(A, n)\n  for curr = n downto 2:\n    m = argmax(A[0..curr-1])\n    if m != curr - 1: flip(m); flip(curr - 1)`,
    useCases: ['Combinatorial prefix-reversal distance bounds and genome rearrangement models.'],
    advantages: ['Strict O(1) auxiliary space, deterministic bounded <= 2n flips.'],
    limitations: ['Quadratic comparison and reversal writes, unstable.'],
  },
  code: { c: cSourceRaw, cpp: cppSourceRaw, javascript: jsSourceRaw, python: pythonSourceRaw, java: javaSourceRaw },
};
