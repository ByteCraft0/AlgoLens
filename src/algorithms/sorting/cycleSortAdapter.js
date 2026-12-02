/**
 * @file cycleSortAdapter.js
 * Write-Minimizing Cycle Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Grounded on canonical `implementations/c/cycle_sort.c` with duplicate-safe slot advancement.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/cycle_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <vector>

void cycleSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int cycleStart = 0; cycleStart <= n - 2; cycleStart++) {
        int item = arr[cycleStart];
        int pos = cycleStart;
        for (int i = cycleStart + 1; i < n; i++) {
            if (arr[i] < item) pos++;
        }
        if (pos == cycleStart) continue;
        while (item == arr[pos]) pos++;
        if (pos != cycleStart) {
            int temp = item; item = arr[pos]; arr[pos] = temp;
        }
        while (pos != cycleStart) {
            pos = cycleStart;
            for (int i = cycleStart + 1; i < n; i++) {
                if (arr[i] < item) pos++;
            }
            while (item == arr[pos]) pos++;
            if (item != arr[pos]) {
                int temp = item; item = arr[pos]; arr[pos] = temp;
            }
        }
    }
}`;

const JS_SOURCE = `function cycleSort(arr) {
    const n = arr.length;
    for (let cycleStart = 0; cycleStart <= n - 2; cycleStart++) {
        let item = arr[cycleStart];
        let pos = cycleStart;
        for (let i = cycleStart + 1; i < n; i++) {
            if (arr[i] < item) pos++;
        }
        if (pos === cycleStart) continue;
        while (item === arr[pos]) pos++;
        if (pos !== cycleStart) [arr[pos], item] = [item, arr[pos]];
        while (pos !== cycleStart) {
            pos = cycleStart;
            for (let i = cycleStart + 1; i < n; i++) {
                if (arr[i] < item) pos++;
            }
            while (item === arr[pos]) pos++;
            if (item !== arr[pos]) [arr[pos], item] = [item, arr[pos]];
        }
    }
    return arr;
}`;

const PYTHON_SOURCE = `def cycle_sort(arr):
    n = len(arr)
    for cycle_start in range(0, n - 1):
        item = arr[cycle_start]
        pos = cycle_start
        for i in range(cycle_start + 1, n):
            if arr[i] < item:
                pos += 1
        if pos == cycle_start:
            continue
        while item == arr[pos]:
            pos += 1
        if pos != cycle_start:
            arr[pos], item = item, arr[pos]
        while pos != cycle_start:
            pos = cycle_start
            for i in range(cycle_start + 1, n):
                if arr[i] < item:
                    pos += 1
            while item == arr[pos]:
                pos += 1
            if item != arr[pos]:
                arr[pos], item = item, arr[pos]
    return arr`;

const JAVA_SOURCE = `public class CycleSort {
    public static void cycleSort(int[] arr) {
        int n = arr.length;
        for (int cycleStart = 0; cycleStart <= n - 2; cycleStart++) {
            int item = arr[cycleStart], pos = cycleStart;
            for (int i = cycleStart + 1; i < n; i++) {
                if (arr[i] < item) pos++;
            }
            if (pos == cycleStart) continue;
            while (item == arr[pos]) pos++;
            if (pos != cycleStart) {
                int t = item; item = arr[pos]; arr[pos] = t;
            }
            while (pos != cycleStart) {
                pos = cycleStart;
                for (int i = cycleStart + 1; i < n; i++) {
                    if (arr[i] < item) pos++;
                }
                while (item == arr[pos]) pos++;
                if (item != arr[pos]) {
                    int t = item; item = arr[pos]; arr[pos] = t;
                }
            }
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 5, cpp: 3, javascript: 1, python: 1, java: 2 },
  countRank: { c: 11, cpp: 9, javascript: 7, python: 7, java: 7 },
  writeSlot: { c: 22, cpp: 14, javascript: 11, python: 14, java: 12 },
  rotateLoop: { c: 29, cpp: 19, javascript: 15, python: 17, java: 17 },
  rotateWrite: { c: 39, cpp: 23, javascript: 18, python: 23, java: 21 },
  complete: { c: 44, cpp: 26, javascript: 21, python: 24, java: 25 },
});

export const cycleSortAdapter = {
  id: 'cycle-sort',
  name: 'Cycle Sort',
  category: 'Sorting',
  categoryTags: [SortingCategoryTag.COMPARISON_BASED, SortingCategoryTag.IN_PLACE],
  dataStructureType: 'array',
  description:
    'Decomposes array permutations into disjoint cycles, writing each item straight into its rank destination to minimize physical memory writes.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,
  capabilities: { arrayView: true, cellViewToggle: true, orderToggle: true },
  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: 'Duplicate-safe cycle slot resolution; minimizes array writes vs swap-based O(n²) sorts.',
  },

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
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let cycleRotations = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      explanation,
      codeLines,
      pointers = [],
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
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            cycleRotations,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          array: { displayMode: 'bars', pointers },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Cycle Sort (${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      if (n === 1) finalized.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        explanation: `Cycle Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const beforeCount = (val, valTag, cycleStart) => {
      let pos = cycleStart;
      for (let i = cycleStart + 1; i < n; i++) {
        comparisons += 1;
        reads += 1;
        const comesBefore = isDesc ? arr[i] > val : arr[i] < val;
        if (comesBefore) {
          pos += 1;
        }
        pushFrame({
          opType: OperationType.COMPARE,
          activeIds: [cycleStart],
          comparisonIds: [i],
          explanation: `Rank scan (held=${val}${valTag}): arr[${i}] (${arr[i]}${tags[i]}) ${comesBefore ? (isDesc ? '> held → pos++' : '< held → pos++') : 'does not precede'} (pos=${pos}).`,
          codeLines: CODE_LINES.countRank,
          pointers: [
            { name: 'start', index: cycleStart },
            { name: 'scan', index: i },
            { name: 'pos', index: pos },
          ],
        });
      }
      return pos;
    };

    const skipDuplicates = (item, itemTag, cycleStart, startPos) => {
      let pos = startPos;
      while (item === arr[pos]) {
        reads += 1;
        pos += 1;
        pushFrame({
          opType: OperationType.HIGHLIGHT,
          activeIds: [cycleStart],
          comparisonIds: [pos - 1],
          explanation: `Duplicate collision at [${pos - 1}] (value=${item}${itemTag}): advance pos → ${pos}.`,
          codeLines: CODE_LINES.writeSlot,
          pointers: [
            { name: 'start', index: cycleStart },
            { name: 'pos', index: pos },
          ],
        });
      }
      return pos;
    };

    for (let cycleStart = 0; cycleStart <= n - 2; cycleStart++) {
      let item = arr[cycleStart];
      let itemTag = tags[cycleStart];
      reads += 1;
      let pos = beforeCount(item, itemTag, cycleStart);

      if (pos === cycleStart) {
        finalized.add(cycleStart);
        pushFrame({
          opType: OperationType.FINALIZE,
          activeIds: [cycleStart],
          explanation: `Item ${item}${itemTag} is already at rank pos=${cycleStart} (0 writes needed).`,
          codeLines: CODE_LINES.countRank,
          pointers: [{ name: 'pos', index: cycleStart }],
        });
        continue;
      }

      pos = skipDuplicates(item, itemTag, cycleStart, pos);

      if (pos !== cycleStart) {
        reads += 1;
        writes += 1;
        const displaced = arr[pos];
        const displacedTag = tags[pos];
        arr[pos] = item;
        tags[pos] = itemTag;
        item = displaced;
        itemTag = displacedTag;
        cycleRotations += 1;
        finalized.add(pos);

        pushFrame({
          opType: OperationType.WRITE,
          modifiedIds: [pos],
          explanation: `Place held item into arr[${pos}]; displaced ${item}${itemTag} is now held.`,
          codeLines: CODE_LINES.writeSlot,
          pointers: [{ name: 'start', index: cycleStart }, { name: 'pos', index: pos }],
        });
      }

      while (pos !== cycleStart) {
        pos = beforeCount(item, itemTag, cycleStart);
        pos = skipDuplicates(item, itemTag, cycleStart, pos);
        if (item !== arr[pos]) {
          reads += 1;
          writes += 1;
          const displaced = arr[pos];
          const displacedTag = tags[pos];
          arr[pos] = item;
          tags[pos] = itemTag;
          item = displaced;
          itemTag = displacedTag;
          cycleRotations += 1;
          finalized.add(pos);

          pushFrame({
            opType: OperationType.WRITE,
            modifiedIds: [pos],
            explanation: `Cycle rotation #${cycleRotations}: wrote item into arr[${pos}], next held item = ${item}${itemTag}.`,
            codeLines: CODE_LINES.rotateWrite,
            pointers: [{ name: 'start', index: cycleStart }, { name: 'pos', index: pos }],
          });
        }
      }
      finalized.add(cycleStart);
    }

    for (let k = 0; k < n; k++) finalized.add(k);
    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `Cycle Sort Complete (${writes} actual writes, ${cycleRotations} cycle placements): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n^2)', average: 'O(n^2)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Every element executes at most one write into its cycle destination (optimal memory writes among in-place sorts) while still scanning ranks in Θ(n²) time.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Permutation-cycle decomposition sort minimizing physical writes to flash/EEPROM storage.',
    howItWorks: ['Pick item at cycleStart and count elements strictly smaller after cycleStart.', 'Advance past duplicates before writing.', 'Rotate evicted elements around the cycle until returning to cycleStart.'],
    invariant: 'Each write places its written item directly into a verified final index.',
    stability: { isStable: false, explanation: 'Duplicate-skipping cycle displacement does not preserve original arrival order.' },
    pseudocode: `CYCLE-SORT(A, n)\n  for cycleStart = 0 to n - 2:\n    find pos for item = A[cycleStart]\n    skip duplicates; swap item into A[pos]\n    while pos != cycleStart: find pos, skip duplicates, write A[pos]`,
    useCases: ['Write-limited flash/EEPROM storage where memory writes shorten hardware lifespan.'],
    advantages: ['Theoretical minimum number of array writes for general permutation sorting.'],
    limitations: ['Always Θ(n²) comparisons; not stable.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
