/**
 * @file twoPointerAdapterHelpers.js
 * Shared pure-JS utilities reused across all 14 AlgoLens Phase 02.2 Two-Pointer adapters.
 */

import { OperationType } from '../../engine/types.js';
import { createTrackedElements } from '../../engine/identityUtils.js';
import { createSeededGenerator } from '../sorting/sortingAdapterHelpers.js';

export { createSeededGenerator };

/**
 * Generates deterministic presets/arrays for Two-Pointer algorithms.
 * @param {'sorted'|'unsorted'|'nonNegativeHeights'|'dutchFlag'|'zerosHeavy'|'duplicatesSorted'} kind
 * @param {number} size
 * @param {number} seed
 */
export function generateTwoPointerDataset(kind = 'sorted', size = 12, seed = 42) {
  const rng = createSeededGenerator(seed);
  const clamped = Math.max(0, Math.min(50, Math.floor(size)));
  const arr = [];

  if (kind === 'dutchFlag') {
    for (let i = 0; i < clamped; i++) {
      arr.push(Math.floor(rng() * 3));
    }
    return arr;
  }

  if (kind === 'nonNegativeHeights') {
    for (let i = 0; i < clamped; i++) {
      arr.push(Math.floor(rng() * 14));
    }
    return arr;
  }

  if (kind === 'zerosHeavy') {
    for (let i = 0; i < clamped; i++) {
      arr.push(rng() < 0.42 ? 0 : Math.floor(rng() * 25) - 5);
    }
    return arr;
  }

  if (kind === 'duplicatesSorted') {
    let cur = -6 + Math.floor(rng() * 5);
    for (let i = 0; i < clamped; i++) {
      if (i > 0 && rng() >= 0.45) {
        cur += 1 + Math.floor(rng() * 4);
      }
      arr.push(cur);
    }
    return arr;
  }

  if (kind === 'sorted') {
    let cur = -14 + Math.floor(rng() * 7);
    for (let i = 0; i < clamped; i++) {
      cur += Math.floor(rng() * 6);
      arr.push(cur);
    }
    return arr;
  }

  for (let i = 0; i < clamped; i++) {
    arr.push(Math.floor(rng() * 30) - 10);
  }
  return arr;
}

/**
 * Normalizes a Two-Pointer ExecutionFrame payload cleanly with safe array overlays.
 */
export function createTwoPointerFrame({
  stepIndex,
  operationType,
  state,
  activeIds = [],
  comparisonIds = [],
  modifiedIds = [],
  finalizedIds = [],
  eliminatedIds = [],
  pivotId = null,
  pointers = [],
  explanation,
  codeLine = null,
  codeLines = null,
  stats,
  twoPointerMeta = null,
  twoPointerResult = null,
  elementTags = null,
  originIndices = null,
  displayMode = 'cells',
  auxiliary = null,
  partition = null,
}) {
  const custom = { ...(stats?.custom || {}) };
  const frameStats = {
    comparisons: Number(stats?.comparisons) || 0,
    swaps: Number(stats?.swaps) || 0,
    reads: Number(stats?.reads) || 0,
    writes: Number(stats?.writes) || 0,
    custom,
  };

  const metadata = {
    ...(elementTags ? { elementTags } : {}),
    ...(originIndices ? { originIndices } : {}),
    ...(codeLines ? { codeLines } : {}),
    array: {
      displayMode,
      ...(pointers.length > 0 ? { pointers } : {}),
    },
    ...(auxiliary ? { auxiliary } : {}),
    ...(partition ? { partition } : {}),
    twoPointer: {
      ...(twoPointerMeta || {}),
      pointers,
      eliminatedIds,
    },
    ...(twoPointerResult ? { twoPointerResult } : {}),
  };

  return {
    stepIndex,
    operationType,
    state: [...state],
    activeIds: [...activeIds],
    comparisonIds: [...comparisonIds],
    modifiedIds: [...modifiedIds],
    finalizedIds: [...finalizedIds],
    pivotId,
    explanation,
    codeLine,
    stats: frameStats,
    metadata,
  };
}

/**
 * Runs explicit deterministic Insertion Sort preprocessing on integer values while preserving
 * duplicate identity tags and original indices (for Three Sum & Four Sum).
 * Preprocessing operations are tracked in stats.custom.preprocessing* without inflating search stats.
 */
export function runSortPreprocessingWithFrames({
  inputValues,
  codeLines,
  frames,
  stats,
  resultType,
  visualizerKind = 'combination-results',
  buildTwoPointerResultFn,
}) {
  const tracked = createTrackedElements(inputValues, { idPrefix: 'tp-item' });
  const working = tracked.map((item) => ({ ...item }));
  let alreadySorted = true;
  for (let i = 1; i < working.length; i++) {
    if (working[i].value < working[i - 1].value) {
      alreadySorted = false;
      break;
    }
  }

  const getValues = () => working.map((item) => item.value);
  const getTags = () => working.map((item) => item.tag);
  const getOrigins = () => working.map((item) => item.initialIndex);

  if (alreadySorted) {
    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.STAGE_TRANSITION,
        state: getValues(),
        pointers: [],
        elementTags: getTags(),
        originIndices: getOrigins(),
        explanation:
          'Stage 1 (Preprocessing): Array is already ascending sorted (0 swaps needed); proceeding to Two-Pointer Search.',
        codeLine: codeLines?.c || null,
        codeLines,
        stats,
        twoPointerMeta: {
          stage: 'preprocessing',
          stageLabel: 'Stage 1: Preprocessing (Already Sorted)',
          visualizerKind,
          results: [],
        },
        twoPointerResult: buildTwoPointerResultFn({
          status: 'running',
          resultType,
          count: 0,
        }),
      })
    );
    return working;
  }

  frames.push(
    createTwoPointerFrame({
      stepIndex: frames.length,
      operationType: OperationType.STAGE_TRANSITION,
      state: getValues(),
      pointers: [],
      elementTags: getTags(),
      originIndices: getOrigins(),
      explanation:
        'Stage 1 (Preprocessing): Sorting input array ascending via Insertion Sort while tracking original element identities.',
      codeLine: codeLines?.c || null,
      codeLines,
      stats,
      twoPointerMeta: {
        stage: 'preprocessing',
        stageLabel: 'Stage 1: Insertion Sort Preprocessing',
        visualizerKind,
        results: [],
      },
      twoPointerResult: buildTwoPointerResultFn({
        status: 'running',
        resultType,
        count: 0,
      }),
    })
  );

  for (let i = 1; i < working.length; i++) {
    const keyItem = working[i];
    stats.custom.preprocessingReads += 1;
    let j = i - 1;

    while (j >= 0) {
      stats.custom.preprocessingReads += 1;
      stats.custom.preprocessingComparisons += 1;
      if (working[j].value > keyItem.value) {
        working[j + 1] = working[j];
        stats.custom.preprocessingWrites += 1;
        stats.custom.preprocessingSwaps += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.SORT_STEP,
            state: getValues(),
            activeIds: [j, j + 1],
            modifiedIds: [j + 1],
            pointers: [
              { name: 'key', index: i, role: 'anchor', color: 'slate' },
              { name: 'scan', index: j, role: 'secondary', color: 'cyan' },
            ],
            elementTags: getTags(),
            originIndices: getOrigins(),
            explanation: `Preprocessing shift: ${working[j].value}${working[j].tag} > ${keyItem.value}${keyItem.tag}, shifting right to index ${j + 1}.`,
            codeLine: codeLines?.c || null,
            codeLines,
            stats,
            twoPointerMeta: {
              stage: 'preprocessing',
              stageLabel: 'Stage 1: Insertion Sort Preprocessing',
              visualizerKind,
              results: [],
            },
          })
        );
        j--;
      } else {
        break;
      }
    }

    working[j + 1] = keyItem;
    stats.custom.preprocessingWrites += 1;
  }

  frames.push(
    createTwoPointerFrame({
      stepIndex: frames.length,
      operationType: OperationType.STAGE_TRANSITION,
      state: getValues(),
      finalizedIds: [],
      pointers: [],
      elementTags: getTags(),
      originIndices: getOrigins(),
      explanation: `Stage 1 complete: array sorted [${getValues().join(', ')}] in ${stats.custom.preprocessingComparisons} preprocessing comparisons. Starting Stage 2 (Two-Pointer Search).`,
      codeLine: codeLines?.c || null,
      codeLines,
      stats,
      twoPointerMeta: {
        stage: 'search',
        stageLabel: 'Stage 2: Multi-Pointer Search',
        visualizerKind,
        results: [],
      },
    })
  );

  return working;
}

/**
 * Helper to create normalized codeLines maps across all 5 languages.
 */
export function makeCodeLines(c, cpp, javascript, python, java) {
  return { c, cpp, javascript, python, java };
}
