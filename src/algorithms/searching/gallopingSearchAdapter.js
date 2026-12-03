/**
 * @file gallopingSearchAdapter.js
 * Galloping Search Adapter for AlgoLens Phase 02.1 (Batch C).
 * Variant of Exponential Search supporting a configurable starting hint position.
 */

import { OperationType, SearchingCategoryTag } from '../../engine/types.js';
import {
  buildSearchResult,
  SearchResultType,
  validateSearchingInput,
} from '../../engine/searchingContract.js';
import {
  buildEmptySearchFrames,
  buildStandardSearchPresets,
  createSearchFrame,
  getEliminatedOutsideRange,
  makeSearchRange,
} from './searchingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/galloping_search.c?raw';

const CPP_SOURCE = `#include <algorithm>
#include <vector>

int gallopingSearch(const std::vector<int>& arr, int target, int startHint = 0) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int hint = std::max(0, std::min(startHint, n - 1));
    if (arr[hint] == target) return hint;

    int low = 0, high = n - 1;
    if (arr[hint] < target) {
        int prevOffset = 0, offset = 1;
        while (hint + offset < n && arr[hint + offset] < target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = hint + prevOffset + 1;
        high = std::min(hint + offset, n - 1);
    } else {
        int prevOffset = 0, offset = 1;
        while (hint - offset >= 0 && arr[hint - offset] > target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = std::max(hint - offset, 0);
        high = hint - prevOffset - 1;
    }

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`;

const JS_SOURCE = `function gallopingSearch(arr, target, startHint = 0) {
    const n = arr.length;
    if (n === 0) return -1;
    const hint = Math.max(0, Math.min(startHint, n - 1));
    if (arr[hint] === target) return hint;

    let low = 0;
    let high = n - 1;
    if (arr[hint] < target) {
        let prevOffset = 0;
        let offset = 1;
        while (hint + offset < n && arr[hint + offset] < target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = hint + prevOffset + 1;
        high = Math.min(hint + offset, n - 1);
    } else {
        let prevOffset = 0;
        let offset = 1;
        while (hint - offset >= 0 && arr[hint - offset] > target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = Math.max(hint - offset, 0);
        high = hint - prevOffset - 1;
    }

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`;

const PYTHON_SOURCE = `def galloping_search(arr, target, start_hint=0):
    n = len(arr)
    if n == 0:
        return -1
    hint = max(0, min(start_hint, n - 1))
    if arr[hint] == target:
        return hint

    if arr[hint] < target:
        prev_offset, offset = 0, 1
        while hint + offset < n and arr[hint + offset] < target:
            prev_offset = offset
            offset *= 2
        low = hint + prev_offset + 1
        high = min(hint + offset, n - 1)
    else:
        prev_offset, offset = 0, 1
        while hint - offset >= 0 and arr[hint - offset] > target:
            prev_offset = offset
            offset *= 2
        low = max(hint - offset, 0)
        high = hint - prev_offset - 1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`;

const JAVA_SOURCE = `public class GallopingSearch {
    public static int gallopingSearch(int[] arr, int target, int startHint) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int hint = Math.max(0, Math.min(startHint, n - 1));
        if (arr[hint] == target) return hint;

        int low, high;
        if (arr[hint] < target) {
            int prevOffset = 0, offset = 1;
            while (hint + offset < n && arr[hint + offset] < target) {
                prevOffset = offset;
                offset *= 2;
            }
            low = hint + prevOffset + 1;
            high = Math.min(hint + offset, n - 1);
        } else {
            int prevOffset = 0, offset = 1;
            while (hint - offset >= 0 && arr[hint - offset] > target) {
                prevOffset = offset;
                offset *= 2;
            }
            low = Math.max(hint - offset, 0);
            high = hint - prevOffset - 1;
        }

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }

    public static int gallopingSearch(int[] arr, int target) {
        return gallopingSearch(arr, target, 0);
    }
}`;

const CODE_LINES = {
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  checkHint: { c: 18, cpp: 8, javascript: 5, python: 6, java: 6 },
  gallopForward: { c: 27, cpp: 13, javascript: 12, python: 11, java: 11 },
  gallopBackward: { c: 36, cpp: 21, javascript: 21, python: 18, java: 19 },
  binaryRange: { c: 44, cpp: 29, javascript: 29, python: 24, java: 27 },
  binaryProbe: { c: 45, cpp: 30, javascript: 30, python: 25, java: 28 },
  found: { c: 47, cpp: 31, javascript: 31, python: 27, java: 29 },
  notFound: { c: 55, cpp: 35, javascript: 35, python: 32, java: 33 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  supportsStartHint: true,
  restrictionNote:
    'Variant of Exponential Search supporting a configurable startHint index in [0..n-1].',
};

export const gallopingSearchAdapter = {
  id: 'galloping-search',
  name: 'Galloping Search',
  category: 'Searching',
  subCategory: 'Specialized Binary Search (Variant of Exponential Search)',
  isVariant: true,
  variantOf: 'exponential-search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.SPECIALIZED_BINARY,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Hint-guided exponential probing (forward or backward from startHint by 1, 2, 4, 8...) followed by bounded Binary Search. Exponential Search is the startHint=0 special case.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 42, startHint: 4 },
  presets: [
    { label: 'Hint Middle (4)', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 42, startHint: 4 } },
    { label: 'Gallop Left', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 9, startHint: 7 } },
    { label: 'Hint Direct Hit', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 27, startHint: 4 } },
    { label: 'Absent', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 50, startHint: 3 } },
    ...buildStandardSearchPresets({ sorted: true }).slice(5),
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

    const rawHint = Number(input?.startHint ?? 0);
    const hint = Number.isInteger(rawHint) ? Math.max(0, Math.min(rawHint, n - 1)) : 0;

    const frames = [];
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

    const makeFormula = (dir, offset, low, high, mid = null) => ({
      title: 'Hinted Galloping Range Expansion',
      expression: 'probe = hint ± 2^k; then Binary Search on [low..high]',
      substituted:
        dir === 'binary'
          ? `Binary Search on [${low}..${high}]${mid !== null ? `, mid=${mid}` : ''} (from hint=${hint})`
          : `startHint=${hint}, direction=${dir}, stride offset=${offset}`,
      note: 'Galloping Search generalizes Exponential Search (startHint = 0) to any hinted starting index.',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Galloping Search for target ${target} starting from startHint = ${hint} (arr[${hint}] = ${arr[hint]}).`,
        codeLines: CODE_LINES.init,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: hint,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'hint', index: hint, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula('init', 0, 0, n - 1),
      })
    );

    iterations += 1;
    probes += 1;
    reads += 1;
    comparisons += 1;
    const hitHint = arr[hint] === target;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.TARGET_COMPARE,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        comparisonIds: [hint],
        explanation: hitHint
          ? `arr[${hint}] == ${target}: immediate hit at startHint!`
          : arr[hint] < target
            ? `arr[${hint}] (${arr[hint]}) < ${target}: galloping forward from hint=${hint} by doubling offsets.`
            : `arr[${hint}] (${arr[hint]}) > ${target}: galloping backward from hint=${hint} by doubling offsets.`,
        codeLines: CODE_LINES.checkHint,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: hint,
          probeIndex: hint,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'hint', index: hint, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(arr[hint] < target ? 'forward' : 'backward', 1, 0, n - 1),
      })
    );

    if (hitHint) {
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.FOUND,
          state: arr,
          finalizedIds: [hint],
          explanation: `Target ${target} found directly at startHint index ${hint}.`,
          codeLines: CODE_LINES.checkHint,
          stats: buildStats(hint, hint, hint),
          searchMeta: {
            low: hint,
            high: hint,
            mid: hint,
            probeIndex: hint,
            foundIndex: hint,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, hint, hint),
            pointers: [{ name: 'FOUND', index: hint, role: 'found' }],
          },
          searchResult: buildSearchResult({
            status: 'found',
            found: true,
            index: hint,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: arr[hint],
          }),
          formula: makeFormula('found', 0, hint, hint),
        })
      );
      return frames;
    }

    let low = 0;
    let high = n - 1;

    if (arr[hint] < target) {
      let prevOffset = 0;
      let offset = 1;
      while (hint + offset < n) {
        const probeIdx = hint + offset;
        iterations += 1;
        probes += 1;
        reads += 1;
        comparisons += 1;
        const cont = arr[probeIdx] < target;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.BLOCK_JUMP,
            state: arr,
            activeIds: makeSearchRange(hint + prevOffset + 1, n - 1),
            comparisonIds: [probeIdx],
            explanation: cont
              ? `Forward gallop probe hint + ${offset} = ${probeIdx}: arr[${probeIdx}] (${arr[probeIdx]}) < ${target}; doubling stride to ${offset * 2}.`
              : `Forward gallop probe hint + ${offset} = ${probeIdx}: arr[${probeIdx}] (${arr[probeIdx]}) >= ${target}; bracket found.`,
            codeLines: CODE_LINES.gallopForward,
            stats: buildStats(hint + prevOffset + 1, n - 1, null),
            searchMeta: {
              low: hint + prevOffset + 1,
              high: n - 1,
              mid: probeIdx,
              probeIndex: probeIdx,
              target,
              eliminatedIndices: makeSearchRange(0, hint + prevOffset),
              pointers: [
                { name: 'hint', index: hint, role: 'low' },
                { name: 'gallop', index: probeIdx, role: 'probe' },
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
            formula: makeFormula('forward', offset, hint + prevOffset + 1, n - 1),
          })
        );
        if (!cont) break;
        prevOffset = offset;
        offset *= 2;
      }
      low = hint + prevOffset + 1;
      high = Math.min(hint + offset, n - 1);
    } else {
      let prevOffset = 0;
      let offset = 1;
      while (hint - offset >= 0) {
        const probeIdx = hint - offset;
        iterations += 1;
        probes += 1;
        reads += 1;
        comparisons += 1;
        const cont = arr[probeIdx] > target;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.BLOCK_JUMP,
            state: arr,
            activeIds: makeSearchRange(0, hint - prevOffset - 1),
            comparisonIds: [probeIdx],
            explanation: cont
              ? `Backward gallop probe hint - ${offset} = ${probeIdx}: arr[${probeIdx}] (${arr[probeIdx]}) > ${target}; doubling stride to ${offset * 2}.`
              : `Backward gallop probe hint - ${offset} = ${probeIdx}: arr[${probeIdx}] (${arr[probeIdx]}) <= ${target}; bracket found.`,
            codeLines: CODE_LINES.gallopBackward,
            stats: buildStats(0, hint - prevOffset - 1, null),
            searchMeta: {
              low: 0,
              high: hint - prevOffset - 1,
              mid: probeIdx,
              probeIndex: probeIdx,
              target,
              eliminatedIndices: makeSearchRange(hint - prevOffset, n - 1),
              pointers: [
                { name: 'gallop', index: probeIdx, role: 'probe' },
                { name: 'hint', index: hint, role: 'high' },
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
            formula: makeFormula('backward', offset, 0, hint - prevOffset - 1),
          })
        );
        if (!cont) break;
        prevOffset = offset;
        offset *= 2;
      }
      low = Math.max(hint - offset, 0);
      high = hint - prevOffset - 1;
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
            ? `Bounded Binary Search phase on bracketed interval [${low}..${high}].`
            : `Gallop bracket [${low}..${high}] is empty; target ${target} absent.`,
        codeLines: CODE_LINES.binaryRange,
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
        formula: makeFormula('binary', 0, low, high),
      })
    );

    while (low <= high) {
      iterations += 1;
      const mid = low + Math.floor((high - low) / 2);
      probes += 1;
      reads += 1;
      const eliminated = getEliminatedOutsideRange(n, low, high);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Bounded refinement probe mid = ${mid} (arr[${mid}] = ${arr[mid]}).`,
          codeLines: CODE_LINES.binaryProbe,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid,
            probeIndex: mid,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'mid', index: mid, role: 'mid' },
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
          formula: makeFormula('binary', 0, low, high, mid),
        })
      );

      comparisons += 1;
      const isEq = arr[mid] === target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [mid],
          explanation: isEq
            ? `arr[${mid}] == ${target}: target located!`
            : arr[mid] < target
              ? `arr[${mid}] (${arr[mid]}) < ${target}: setting low = ${mid + 1}.`
              : `arr[${mid}] (${arr[mid]}) > ${target}: setting high = ${mid - 1}.`,
          codeLines: isEq ? CODE_LINES.found : CODE_LINES.binaryProbe,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid,
            probeIndex: mid,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'mid', index: mid, role: 'mid' },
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
          formula: makeFormula('binary', 0, low, high, mid),
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid],
            explanation: `Target ${target} found at index ${mid} (hint=${hint}, ${probes} probe(s)).`,
            codeLines: CODE_LINES.found,
            stats: buildStats(mid, mid, mid),
            searchMeta: {
              low,
              high,
              mid,
              probeIndex: mid,
              foundIndex: mid,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'FOUND', index: mid, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: mid,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[mid],
            }),
            formula: makeFormula('binary', 0, low, high, mid),
          })
        );
        return frames;
      }

      if (arr[mid] < target) low = mid + 1;
      else high = mid - 1;
      rangeReductions += 1;
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Galloping refinement exhausted. Target ${target} is absent.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(low, high, null),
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
        formula: makeFormula('binary', 0, low, high),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log d)',
      worst: 'O(log n)',
      bestNote: 'Target sits at startHint',
      averageNote: 'd = |targetIndex - startHint| distance from starting hint',
      worstNote: 'At most 2 * log2(n) probes when target is far from hint',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds and offset',
    },
    explanation:
      'Galloping Search achieves O(log d) complexity proportional to the distance d from the starting hint, generalizing Exponential Search (which fixes startHint = 0).',
  },

  educationalDetails: {
    definition:
      'Galloping Search probes outward from a configurable starting hint index using exponentially doubling strides (1, 2, 4, 8, ...), then runs bounded Binary Search on the discovered bracket.',
    coreIntuition:
      'In streaming merges (like TimSort galloping mode) or repeated nearby queries, we already have a good guess `startHint`. Exponentially expanding from `startHint` takes O(log d) time where d is the distance to the target.',
    howItWorks: [
      'Clamp startHint into [0..n - 1] and check arr[hint] == target.',
      'If arr[hint] < target, gallop forward at hint + 1, hint + 2, hint + 4...; else gallop backward at hint - 1, hint - 2, hint - 4....',
      'Clamp the discovered bracket [low..high] safely within [0..n - 1].',
      'Execute bounded Binary Search on [low..high].',
    ],
    inputRequirements: 'Requires an ascending sorted integer array and optional startHint in [0..n - 1].',
    properties: [
      { name: 'Relationship to Exponential Search', description: 'Exponential Search is simply Galloping Search with startHint = 0.' },
      { name: 'Bidirectional Expansion', description: 'Can gallop either forward or backward depending on arr[startHint] vs target.' },
    ],
    invariant:
      'The bracket [low..high] produced by galloping contains every index where target could possibly reside.',
    pseudocode: `function gallopingSearch(arr, n, target, startHint):
  hint = clamp(startHint, 0, n - 1)
  if arr[hint] == target: return hint
  if arr[hint] < target: gallop forward to bracket [low..high]
  else: gallop backward to bracket [low..high]
  return binarySearchRange(arr, low, high, target)`,
    advantages: [
      'Adapts to locality: O(log d) when target is distance d from the hint.',
    ],
    limitations: [
      'Slightly higher constant factor than Binary Search when startHint is far from the target.',
    ],
    commonMistakes: [
      'Forgetting to clamp hint + offset or hint - offset against 0 and n - 1.',
    ],
    useCases: [
      'TimSort galloping merge, B-tree / sorted-run intersection, and finger searching.',
    ],
    relatedAlgorithms: [
      'Exponential Search (startHint = 0 forward-only case)',
      'Iterative Binary Search',
    ],
    comparisonWithOthers:
      'While Exponential Search always starts at index 0, Galloping Search accepts any starting hint and expands exponentially in whichever direction the target lies.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
