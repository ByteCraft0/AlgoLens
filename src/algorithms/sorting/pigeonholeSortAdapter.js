/**
 * @file pigeonholeSortAdapter.js
 * Pigeonhole Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { validateSortingInput } from '../../engine/sortingContract.js';
import { makeRange, parseSortingPayload } from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/pigeonhole_sort.c?raw';

const MAX_PIGEONHOLE_RANGE = 250;
const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <algorithm>
#include <vector>

void pigeonholeSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minVal = *std::min_element(arr.begin(), arr.end());
    int maxVal = *std::max_element(arr.begin(), arr.end());
    int range = maxVal - minVal + 1;

    std::vector<std::vector<int>> holes(range);
    for (int x : arr) holes[x - minVal].push_back(x);

    int idx = 0;
    for (const auto& hole : holes) {
        for (int v : hole) arr[idx++] = v;
    }
}`;

const JS_SOURCE = `function pigeonholeSort(arr) {
    if (arr.length <= 1) return arr;
    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const range = maxVal - minVal + 1;
    const holes = Array.from({ length: range }, () => []);

    for (const x of arr) holes[x - minVal].push(x);

    let idx = 0;
    for (const hole of holes) {
        for (const v of hole) arr[idx++] = v;
    }
    return arr;
}`;

const PYTHON_SOURCE = `def pigeonhole_sort(arr):
    if len(arr) <= 1:
        return arr
    min_val, max_val = min(arr), max(arr)
    rng = max_val - min_val + 1
    holes = [[] for _ in range(rng)]
    for x in arr:
        holes[x - min_val].append(x)
    idx = 0
    for hole in holes:
        for v in hole:
            arr[idx] = v
            idx += 1
    return arr`;

const JAVA_SOURCE = `import java.util.ArrayList;
import java.util.List;

public class PigeonholeSort {
    public static void pigeonholeSort(int[] arr) {
        if (arr.length <= 1) return;
        int minVal = arr[0], maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        int range = maxVal - minVal + 1;
        List<List<Integer>> holes = new ArrayList<>();
        for (int i = 0; i < range; i++) holes.add(new ArrayList<>());
        for (int v : arr) holes.get(v - minVal).add(v);
        int idx = 0;
        for (List<Integer> hole : holes) {
            for (int v : hole) arr[idx++] = v;
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 8, cpp: 4, javascript: 1, python: 1, java: 5 },
  distribute: { c: 53, cpp: 12, javascript: 8, python: 7, java: 15 },
  collect: { c: 59, cpp: 16, javascript: 12, python: 11, java: 18 },
  complete: { c: 67, cpp: 18, javascript: 14, python: 14, java: 20 },
});

export const pigeonholeSortAdapter = {
  id: 'pigeonhole-sort',
  name: 'Pigeonhole Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.NON_COMPARISON_BASED,
    SortingCategoryTag.DISTRIBUTION_BASED,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Maps every integer key directly into an exact value-indexed pigeonhole using min-offset normalization and gathers occupied pigeonholes in order.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: false,
  capabilities: { arrayView: true, cellViewToggle: true, buckets: true },
  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -125,
    maxValue: 125,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: `Integers within compact range (max - min + 1 <= ${MAX_PIGEONHOLE_RANGE}) to keep pigeonhole space bounded.`,
  },

  validateInput(input) {
    const { array } = parseSortingPayload(input);
    const check = validateSortingInput(array, this.inputConstraints);
    if (!check.isValid) return check;
    const vals = check.sanitizedInput;
    if (vals.length > 1) {
      const range = Math.max(...vals) - Math.min(...vals) + 1;
      if (range > MAX_PIGEONHOLE_RANGE) {
        return {
          isValid: false,
          error: `Value range (${range}) exceeds safe pigeonhole limit (${MAX_PIGEONHOLE_RANGE}).`,
        };
      }
    }
    return { isValid: true, sanitizedInput: vals };
  },

  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input) {
    const { array } = parseSortingPayload(input);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const tags = buildDuplicateTags(arr);
    const frames = [];

    const comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let bucketDistributions = 0;

    const pushFrame = ({ opType, activeIds = [], modifiedIds = [], finalizedIds = [], explanation, codeLines, buckets = null }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalizedIds],
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            bucketDistributions,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          buckets,
          array: { displayMode: 'cells' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Pigeonhole Sort (0 comparisons) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Pigeonhole Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const range = maxVal - minVal + 1;
    reads += n;

    // Sparse map of holes so large gaps stay fast & readable while preserving exact ordered range
    const holeMap = new Map();
    for (const val of arr) {
      const h = val - minVal;
      if (!holeMap.has(h)) holeMap.set(h, []);
    }
    const displayHoles =
      range <= 16
        ? makeRange(0, range - 1)
        : Array.from(holeMap.keys()).sort((a, b) => a - b);

    const buildBuckets = (phase, phaseLabel, activeHole = null) => ({
      phase,
      phaseLabel,
      activeBucketId: activeHole !== null ? `hole-${activeHole}` : null,
      buckets: displayHoles.map((h) => ({
        id: `hole-${h}`,
        label: `Hole[${h}] (val=${h + minVal})`,
        items: (holeMap.get(h) || []).map((it) => ({ ...it })),
      })),
    });

    for (let i = 0; i < n; i++) {
      reads += 1;
      const h = arr[i] - minVal;
      bucketDistributions += 1;
      holeMap.get(h).push({
        id: `p-${i}`,
        value: arr[i],
        tag: tags[i],
        status: 'active',
      });

      pushFrame({
        opType: OperationType.DISTRIBUTE,
        activeIds: [i],
        explanation: `Place arr[${i}] (${arr[i]}${tags[i]}) into Pigeonhole[${h}] (offset = ${arr[i]} - ${minVal}).`,
        codeLines: CODE_LINES.distribute,
        buckets: buildBuckets('distribute', `Stage 1: Distribute (k=${range})`, h),
      });
    }

    let writeIdx = 0;
    const sortedHoles = Array.from(holeMap.keys()).sort((a, b) => a - b);
    for (const h of sortedHoles) {
      for (const item of holeMap.get(h)) {
        arr[writeIdx] = item.value;
        tags[writeIdx] = item.tag;
        writes += 1;
        pushFrame({
          opType: OperationType.COLLECT,
          modifiedIds: [writeIdx],
          finalizedIds: makeRange(0, writeIdx),
          explanation: `Gather ${item.value}${item.tag} from Hole[${h}] → arr[${writeIdx}].`,
          codeLines: CODE_LINES.collect,
          buckets: buildBuckets('collect', 'Stage 2: Ordered Collection', h),
        });
        writeIdx += 1;
      }
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Pigeonhole Sort Complete (k=${range}, 0 comparisons): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      buckets: buildBuckets('idle', 'Collection Complete'),
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n + Range)', average: 'O(n + Range)', worst: 'O(n + Range)' },
    space: { auxiliary: 'O(n + Range)' },
    explanation: 'Moves actual items directly into value-indexed pigeonhole queues without comparisons.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Value-indexed distribution sort moving actual items/records (rather than just scalar counts) into hole[x - min].',
    howItWorks: ['Compute min, max, and range = max - min + 1.', 'Append each element into hole[x - min].', 'Walk holes sequentially and copy items back to array.'],
    invariant: 'Hole i strictly contains all elements equal to min + i in original arrival order.',
    stability: { isStable: true, explanation: 'Appending elements into per-key FIFO buckets preserves original duplicate order.' },
    pseudocode: `PIGEONHOLE-SORT(A, n)\n  min, max = extrema(A)\n  for x in A: holes[x - min].push(x)\n  concatenate non-empty holes -> A`,
    useCases: ['Compact integer key ranges carrying payload objects.'],
    advantages: ['Stable, zero element comparisons, linear O(n + k) when range is small.'],
    limitations: ['Memory scales with max - min + 1 regardless of n.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
