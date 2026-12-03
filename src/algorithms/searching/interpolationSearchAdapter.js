/**
 * @file interpolationSearchAdapter.js
 * Interpolation Search Adapter for AlgoLens Phase 02.1 (Batch B).
 */

import { OperationType, SearchingCategoryTag } from '../../engine/types.js';
import {
  buildSearchResult,
  SearchResultType,
  validateSearchingInput,
} from '../../engine/searchingContract.js';
import {
  buildEmptySearchFrames,
  createSearchFrame,
  getEliminatedOutsideRange,
  makeSearchRange,
} from './searchingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/interpolation_search.c?raw';

const CPP_SOURCE = `#include <vector>

int interpolationSearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;

    while (low <= high && target >= arr[low] && target <= arr[high]) {
        if (arr[low] == arr[high]) {
            return (arr[low] == target) ? low : -1;
        }
        double ratio = (static_cast<double>(target) - static_cast<double>(arr[low])) / (static_cast<double>(arr[high]) - static_cast<double>(arr[low]));
        int pos = low + static_cast<int>(ratio * (high - low));
        if (pos < low) pos = low;
        if (pos > high) pos = high;

        if (arr[pos] == target) return pos;
        if (arr[pos] < target) low = pos + 1;
        else high = pos - 1;
    }
    return -1;
}`;

const JS_SOURCE = `function interpolationSearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;

    while (low <= high && target >= arr[low] && target <= arr[high]) {
        if (arr[low] === arr[high]) {
            return arr[low] === target ? low : -1;
        }
        const ratio = (target - arr[low]) / (arr[high] - arr[low]);
        let pos = low + Math.floor(ratio * (high - low));
        pos = Math.max(low, Math.min(high, pos));

        if (arr[pos] === target) return pos;
        if (arr[pos] < target) low = pos + 1;
        else high = pos - 1;
    }
    return -1;
}`;

const PYTHON_SOURCE = `def interpolation_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high and arr[low] <= target <= arr[high]:
        if arr[low] == arr[high]:
            return low if arr[low] == target else -1
        pos = low + ((target - arr[low]) * (high - low)) // (arr[high] - arr[low])
        pos = max(low, min(high, pos))

        if arr[pos] == target:
            return pos
        if arr[pos] < target:
            low = pos + 1
        else:
            high = pos - 1
    return -1`;

const JAVA_SOURCE = `public class InterpolationSearch {
    public static int interpolationSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int low = 0;
        int high = arr.length - 1;

        while (low <= high && target >= arr[low] && target <= arr[high]) {
            if (arr[low] == arr[high]) {
                return arr[low] == target ? low : -1;
            }
            double ratio = ((double) target - (double) arr[low]) / ((double) arr[high] - (double) arr[low]);
            int pos = low + (int) (ratio * (high - low));
            if (pos < low) pos = low;
            if (pos > high) pos = high;

            if (arr[pos] == target) return pos;
            if (arr[pos] < target) low = pos + 1;
            else high = pos - 1;
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 12, cpp: 4, javascript: 2, python: 2, java: 4 },
  boundsCheck: { c: 18, cpp: 7, javascript: 5, python: 5, java: 7 },
  equalEnds: { c: 19, cpp: 8, javascript: 6, python: 6, java: 8 },
  probe: { c: 27, cpp: 12, javascript: 10, python: 8, java: 12 },
  found: { c: 32, cpp: 16, javascript: 13, python: 12, java: 16 },
  rangeUpdate: { c: 35, cpp: 17, javascript: 14, python: 14, java: 17 },
  notFound: { c: 40, cpp: 20, javascript: 17, python: 17, java: 20 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'Requires ascending sorted input. Performs best on uniformly distributed keys; worst case O(n) on exponential/skewed gaps.',
};

export const interpolationSearchAdapter = {
  id: 'interpolation-search',
  name: 'Interpolation Search',
  category: 'Searching',
  subCategory: 'Distribution Search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.RANGE_DISTRIBUTION,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Estimates the probe position proportionally from the value range [arr[low]..arr[high]]. Achieves O(log log n) expected steps on uniform distributions while guarding division by zero and out-of-range targets.',
  defaultInput: { array: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], target: 70 },
  presets: [
    { label: 'Uniform (10)', value: { array: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], target: 70 } },
    { label: 'Skewed (Worst)', value: { array: [1, 2, 3, 4, 5, 6, 7, 8, 1000], target: 8 } },
    { label: 'All Equal', value: { array: [15, 15, 15, 15, 15], target: 15 } },
    { label: 'Below Min', value: { array: [10, 20, 30, 40, 50], target: 2 } },
    { label: 'Above Max', value: { array: [10, 20, 30, 40, 50], target: 80 } },
    { label: 'Negatives', value: { array: [-50, -30, -10, 10, 30, 50], target: -10 } },
    { label: 'Single', value: { array: [42], target: 42 } },
    { label: 'Empty', value: { array: [], target: 10 } },
  ],
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: false,
    searchFormula: true,
    recursionTree: false,
    callStack: false,
  },
  inputConstraints: INPUT_CONSTRAINTS,

  validateInput(input) {
    return validateSearchingInput(input, INPUT_CONSTRAINTS);
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const target = Number(input?.target ?? 0);
    const n = arr.length;

    if (n === 0) {
      return buildEmptySearchFrames({
        target,
        resultType: SearchResultType.EXACT_MATCH,
        isBoundary: false,
        codeLinesInit: CODE_LINES.init,
        codeLinesDone: CODE_LINES.notFound,
      });
    }

    const frames = [];
    let low = 0;
    let high = n - 1;
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;

    const buildStats = (curLow, curHigh, resultIndex = null) => {
      const remaining = curHigh >= curLow ? curHigh - curLow + 1 : 0;
      return {
        comparisons,
        swaps: 0,
        reads,
        writes: 0,
        custom: {
          targetComparisons: comparisons,
          probes,
          iterations,
          rangeReductions,
          eliminatedElements: n - remaining,
          candidateUpdates: 0,
          resultIndex,
        },
      };
    };

    const makeFormula = (curLow, curHigh, pos = null, note = '') => ({
      title: 'Linear Interpolation Probe Formula',
      expression: 'pos = low + floor(((target - arr[low]) * (high - low)) / (arr[high] - arr[low]))',
      substituted:
        curLow <= curHigh && arr[curHigh] !== arr[curLow]
          ? `pos = ${curLow} + floor(((${target} - ${arr[curLow]}) * (${curHigh} - ${curLow})) / (${arr[curHigh]} - ${arr[curLow]}))${pos !== null ? ` = ${pos}` : ''}`
          : curLow <= curHigh
            ? `arr[${curLow}] == arr[${curHigh}] == ${arr[curLow]} (zero-denominator guarded)`
            : 'Interval exhausted',
      note: note || 'Expects O(log log n) on uniform values; skewed distributions degrade toward O(n).',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Initialize Interpolation Search for target ${target} over [0..${n - 1}].`,
        codeLines: CODE_LINES.init,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [
            { name: 'low', index: low, role: 'low' },
            { name: 'high', index: high, role: 'high' },
          ],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(low, high, null),
      })
    );

    while (low <= high) {
      reads += 2;
      comparisons += 2;
      const inRange = target >= arr[low] && target <= arr[high];

      if (!inRange) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(low, high),
            comparisonIds: [low, high],
            explanation: `Endpoint check: target ${target} is outside active value bounds [${arr[low]}..${arr[high]}]. Exiting.`,
            codeLines: CODE_LINES.boundsCheck,
            stats: buildStats(low, high, null),
            searchMeta: {
              low,
              high,
              mid: null,
              target,
              eliminatedIndices: getEliminatedOutsideRange(n, low, high),
              pointers: [
                { name: 'low', index: low, role: 'low' },
                { name: 'high', index: high, role: 'high' },
              ],
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(low, high, null, 'Target falls outside [arr[low]..arr[high]].'),
          })
        );
        break;
      }

      iterations += 1;
      const eliminated = getEliminatedOutsideRange(n, low, high);

      if (arr[low] === arr[high]) {
        probes += 1;
        reads += 1;
        comparisons += 1;
        const eq = arr[low] === target;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.PROBE,
            state: arr,
            activeIds: makeSearchRange(low, high),
            comparisonIds: [low],
            explanation: `Equal endpoints arr[${low}] == arr[${high}] == ${arr[low]}: guarded division by zero; checking arr[${low}] == ${target}.`,
            codeLines: CODE_LINES.equalEnds,
            stats: buildStats(low, high, null),
            searchMeta: {
              low,
              high,
              mid: low,
              probeIndex: low,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'pos', index: low, role: 'mid' }],
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(low, high, low, 'Division-by-zero guard triggered because arr[low] == arr[high].'),
          })
        );

        if (eq) {
          frames.push(
            createSearchFrame({
              stepIndex: frames.length,
              operationType: OperationType.FOUND,
              state: arr,
              finalizedIds: [low],
              explanation: `Target ${target} found at index ${low}.`,
              codeLines: CODE_LINES.equalEnds,
              stats: buildStats(low, low, low),
              searchMeta: {
                low,
                high: low,
                mid: low,
                probeIndex: low,
                foundIndex: low,
                target,
                eliminatedIndices: getEliminatedOutsideRange(n, low, low),
                pointers: [{ name: 'FOUND', index: low, role: 'found' }],
              },
              searchResult: buildSearchResult({
                status: 'found',
                found: true,
                index: low,
                resultType: SearchResultType.EXACT_MATCH,
                target,
                matchedValue: arr[low],
              }),
              formula: makeFormula(low, high, low),
            })
          );
          return frames;
        }
        break;
      }

      const ratio = (target - arr[low]) / (arr[high] - arr[low]);
      let pos = low + Math.floor(ratio * (high - low));
      pos = Math.max(low, Math.min(high, pos));

      probes += 1;
      reads += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Iteration ${iterations}: interpolated probe pos = ${pos} (arr[${pos}] = ${arr[pos]}) from value ratio ${ratio.toFixed(2)}.`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: pos,
            probeIndex: pos,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'pos', index: pos, role: 'mid' },
              { name: 'high', index: high, role: 'high' },
            ],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: makeFormula(low, high, pos),
        })
      );

      comparisons += 1;
      const isEq = arr[pos] === target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [pos],
          explanation: isEq
            ? `arr[${pos}] (${arr[pos]}) == ${target}: target found!`
            : arr[pos] < target
              ? `arr[${pos}] (${arr[pos]}) < ${target}: advancing low to ${pos + 1}.`
              : `arr[${pos}] (${arr[pos]}) > ${target}: lowering high to ${pos - 1}.`,
          codeLines: isEq ? CODE_LINES.found : CODE_LINES.rangeUpdate,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: pos,
            probeIndex: pos,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'pos', index: pos, role: 'mid' },
              { name: 'high', index: high, role: 'high' },
            ],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: makeFormula(low, high, pos),
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [pos],
            explanation: `Target ${target} found at index ${pos} in ${probes} probe(s).`,
            codeLines: CODE_LINES.found,
            stats: buildStats(pos, pos, pos),
            searchMeta: {
              low,
              high,
              mid: pos,
              probeIndex: pos,
              foundIndex: pos,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'FOUND', index: pos, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: pos,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[pos],
            }),
            formula: makeFormula(low, high, pos),
          })
        );
        return frames;
      }

      if (arr[pos] < target) {
        low = pos + 1;
      } else {
        high = pos - 1;
      }
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation:
            low <= high
              ? `Updated active interval to [${low}..${high}].`
              : `Bounds crossed (low = ${low} > high = ${high}).`,
          codeLines: CODE_LINES.rangeUpdate,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: null,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, low, high),
            pointers:
              low <= high
                ? [
                    { name: 'low', index: low, role: 'low' },
                    { name: 'high', index: high, role: 'high' },
                  ]
                : [],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: makeFormula(low, high, null),
        })
      );
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Target ${target} is not present in the array.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(1, 0, null),
        searchMeta: {
          low,
          high,
          mid: null,
          target,
          eliminatedIndices: makeSearchRange(0, n - 1),
          pointers: [],
        },
        searchResult: buildSearchResult({
          status: 'not-found',
          found: false,
          index: null,
          resultType: SearchResultType.NOT_FOUND,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(low, high, null),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log log n) (uniform)',
      worst: 'O(n) (skewed)',
      bestNote: 'Initial interpolated guess hits target immediately',
      averageNote: 'Holds only when keys are uniformly distributed',
      worstNote: 'Exponentially spaced or clustered keys shrink range by 1 per step',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds and ratio computation',
    },
    explanation:
      'On uniformly distributed sorted keys, linear interpolation achieves O(log log n) expected probes. On skewed/adversarial sorted arrays (e.g. [1, 2, 3, ..., 10^9]), probes hug one endpoint and degrade to O(n).',
  },

  educationalDetails: {
    definition:
      'Interpolation Search improves upon Binary Search on uniformly distributed sorted data by estimating the target index proportionally to its value between arr[low] and arr[high].',
    coreIntuition:
      'Just like opening a dictionary near the back for "Zebra" instead of the exact middle, Interpolation Search jumps directly near where the target value proportionally belongs.',
    howItWorks: [
      'Verify low <= high and arr[low] <= target <= arr[high].',
      'Guard equal endpoints: if arr[low] == arr[high], return low if arr[low] == target, else -1.',
      'Compute interpolated index pos = low + floor(((target - arr[low]) * (high - low)) / (arr[high] - arr[low])).',
      'Compare arr[pos] with target: return pos if equal, otherwise narrow to [pos + 1..high] or [low..pos - 1].',
    ],
    inputRequirements:
      'Requires ascending sorted integers. Expected O(log log n) assumes approximately uniform value spacing; arbitrary sorted data can degrade to O(n).',
    properties: [
      { name: 'Zero-Denominator Guard', description: 'Explicitly handles arr[low] == arr[high] before dividing.' },
      { name: 'Value-Range Gate', description: 'Checks arr[low] <= target <= arr[high] so pos stays inside [low..high].' },
      { name: 'Distribution Sensitive', description: 'O(log log n) average on uniform data vs O(n) worst case on skewed outliers.' },
    ],
    invariant:
      'If target exists in arr, it lies inside [low..high] and satisfies arr[low] <= target <= arr[high].',
    pseudocode: `function interpolationSearch(arr, n, target):
  low = 0, high = n - 1
  while low <= high and arr[low] <= target <= arr[high]:
    if arr[low] == arr[high]:
      return low if arr[low] == target else -1
    pos = low + floor(((target - arr[low]) * (high - low)) / (arr[high] - arr[low]))
    if arr[pos] == target: return pos
    if arr[pos] < target: low = pos + 1
    else: high = pos - 1
  return -1`,
    advantages: [
      'Extremely fast O(log log n) expected probes on large uniformly distributed datasets.',
    ],
    limitations: [
      'Degrades to O(n) linear time on non-uniform or exponential distributions.',
      'Division/multiplication arithmetic is more expensive per step than Binary Search bit shifts.',
    ],
    commonMistakes: [
      'Dividing by (arr[high] - arr[low]) without checking arr[low] == arr[high] (division by zero).',
      'Forgetting target >= arr[low] && target <= arr[high], allowing pos out of [low..high].',
      'Integer overflow in (target - arr[low]) * (high - low) in 32-bit integer arithmetic.',
    ],
    useCases: [
      'Searching uniformly distributed numeric tables, phonebooks, or timestamped logs.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search (distribution-independent O(log n) worst-case)',
    ],
    comparisonWithOthers:
      'Binary Search always guarantees O(log n) worst-case regardless of value distribution, whereas Interpolation Search trades worst-case safety for O(log log n) speed on uniform data.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
