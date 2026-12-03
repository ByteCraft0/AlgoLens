/**
 * @file metaBinarySearchAdapter.js
 * Meta Binary Search (One-Sided Binary Search) Adapter for AlgoLens Phase 02.1 (Batch C).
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
import cSourceRaw from '../../../implementations/c/meta_binary_search.c?raw';

const CPP_SOURCE = `#include <vector>

int metaBinarySearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;

    int lg = 0;
    int temp = n - 1;
    while (temp > 0) {
        lg++;
        temp >>= 1;
    }
    if (lg == 0) lg = 1;

    int pos = 0;
    for (int bit = lg - 1; bit >= 0; bit--) {
        if (arr[pos] == target) return pos;
        int newPos = pos | (1 << bit);
        if (newPos < n && arr[newPos] <= target) {
            pos = newPos;
        }
    }
    return (arr[pos] == target) ? pos : -1;
}`;

const JS_SOURCE = `function metaBinarySearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;

    let lg = 0;
    let temp = n - 1;
    while (temp > 0) {
        lg++;
        temp >>= 1;
    }
    if (lg === 0) lg = 1;

    let pos = 0;
    for (let bit = lg - 1; bit >= 0; bit--) {
        if (arr[pos] === target) return pos;
        const newPos = pos | (1 << bit);
        if (newPos < n && arr[newPos] <= target) {
            pos = newPos;
        }
    }
    return arr[pos] === target ? pos : -1;
}`;

const PYTHON_SOURCE = `def meta_binary_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1

    lg = max(1, (n - 1).bit_length())
    pos = 0
    for bit in range(lg - 1, -1, -1):
        if arr[pos] == target:
            return pos
        new_pos = pos | (1 << bit)
        if new_pos < n and arr[new_pos] <= target:
            pos = new_pos

    return pos if arr[pos] == target else -1`;

const JAVA_SOURCE = `public class MetaBinarySearch {
    public static int metaBinarySearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;

        int lg = 0;
        int temp = n - 1;
        while (temp > 0) {
            lg++;
            temp >>= 1;
        }
        if (lg == 0) lg = 1;

        int pos = 0;
        for (int bit = lg - 1; bit >= 0; bit--) {
            if (arr[pos] == target) return pos;
            int newPos = pos | (1 << bit);
            if (newPos < n && arr[newPos] <= target) {
                pos = newPos;
            }
        }
        return arr[pos] == target ? pos : -1;
    }
}`;

const CODE_LINES = {
  init: { c: 15, cpp: 7, javascript: 5, python: 6, java: 6 },
  checkAccepted: { c: 27, cpp: 17, javascript: 15, python: 9, java: 16 },
  probeBit: { c: 30, cpp: 18, javascript: 16, python: 11, java: 17 },
  acceptBit: { c: 32, cpp: 20, javascript: 18, python: 13, java: 19 },
  finalCheck: { c: 36, cpp: 23, javascript: 21, python: 15, java: 22 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'One-sided bitwise Binary Search variant; requires ascending sorted integer array.',
};

export const metaBinarySearchAdapter = {
  id: 'meta-binary-search',
  name: 'Meta Binary Search',
  category: 'Searching',
  subCategory: 'Specialized Binary Search (Variant of Binary Search)',
  isVariant: true,
  variantOf: 'binary-search-iterative',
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
    'One-sided Binary Search variant that constructs the target index bit-by-bit from the highest bit down to bit 0 using bitwise OR (pos | (1 << bit)).',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 81 },
  presets: buildStandardSearchPresets({ sorted: true }),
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
        codeLinesDone: CODE_LINES.finalCheck,
        extraCustomStats: { bitwiseDecisions: 0 },
      });
    }

    let lg = 0;
    let temp = n - 1;
    while (temp > 0) {
      lg += 1;
      temp >>= 1;
    }
    if (lg === 0) lg = 1;

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;
    let bitwiseDecisions = 0;
    let pos = 0;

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
          bitwiseDecisions,
          resultIndex,
        },
      };
    };

    const makeFormula = (bit, curPos, candPos) => ({
      title: 'Bitwise Index Construction',
      expression: 'newPos = pos | (1 << bit); accept bit if newPos < n and arr[newPos] <= target',
      substituted: `bit=${bit}, accepted pos=${curPos} (${curPos.toString(2).padStart(lg, '0')}₂), candidate=${candPos !== null ? `${candPos} (${candPos.toString(2).padStart(lg, '0')}₂)` : '—'}`,
      note: 'Builds the greatest index pos where arr[pos] <= target bit-by-bit from MSB to LSB.',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Meta Binary Search for target ${target}: index bit-width = ${lg} bit(s), accepted pos = 0.`,
        codeLines: CODE_LINES.init,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: 0,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'pos=0', index: 0, role: 'low' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(lg - 1, pos, null),
      })
    );

    for (let bit = lg - 1; bit >= 0; bit--) {
      iterations += 1;
      const curHigh = Math.min(n - 1, pos + (1 << (bit + 1)) - 1);
      const eliminated = getEliminatedOutsideRange(n, pos, curHigh);

      // Check current accepted pos
      probes += 1;
      reads += 1;
      comparisons += 1;
      if (arr[pos] === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(pos, curHigh),
            comparisonIds: [pos],
            explanation: `Check accepted pos=${pos}: arr[${pos}] == target (${target}).`,
            codeLines: CODE_LINES.checkAccepted,
            stats: buildStats(pos, curHigh, null),
            searchMeta: {
              low: pos,
              high: curHigh,
              mid: pos,
              probeIndex: pos,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'pos', index: pos, role: 'probe' }],
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(bit, pos, pos),
          })
        );
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [pos],
            explanation: `Accepted pos=${pos} already matches target ${target} (arr[${pos}] == ${target}).`,
            codeLines: CODE_LINES.checkAccepted,
            stats: buildStats(pos, pos, pos),
            searchMeta: {
              low: pos,
              high: pos,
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
            formula: makeFormula(bit, pos, pos),
          })
        );
        return frames;
      }

      const newPos = pos | (1 << bit);
      bitwiseDecisions += 1;

      if (newPos >= n) {
        rangeReductions += 1;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.RANGE_UPDATE,
            state: arr,
            activeIds: makeSearchRange(pos, curHigh),
            explanation: `Bit ${bit}: candidate index ${pos} | (1 << ${bit}) = ${newPos} >= n (${n}); bit ${bit} rejected (kept 0).`,
            codeLines: CODE_LINES.probeBit,
            stats: buildStats(pos, curHigh, null),
            searchMeta: {
              low: pos,
              high: curHigh,
              mid: pos,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'pos', index: pos, role: 'low' }],
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(bit, pos, newPos),
          })
        );
        continue;
      }

      probes += 1;
      reads += 1;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(pos, curHigh),
          explanation: `Bit ${bit}: probing candidate index newPos = ${pos} | (1 << ${bit}) = ${newPos} (arr[${newPos}] = ${arr[newPos]}).`,
          codeLines: CODE_LINES.probeBit,
          stats: buildStats(pos, curHigh, null),
          searchMeta: {
            low: pos,
            high: curHigh,
            mid: newPos,
            probeIndex: newPos,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'pos', index: pos, role: 'low' },
              { name: 'cand', index: newPos, role: 'mid' },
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
          formula: makeFormula(bit, pos, newPos),
        })
      );

      comparisons += 1;
      const accept = arr[newPos] <= target;
      if (accept) {
        pos = newPos;
      }
      rangeReductions += 1;
      const nextHigh = Math.min(n - 1, pos + (1 << bit) - 1);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(pos, nextHigh),
          comparisonIds: [newPos],
          candidateIds: [pos],
          explanation: accept
            ? `arr[${newPos}] (${arr[newPos]}) <= ${target}: bit ${bit} accepted! Updated pos = ${pos}.`
            : `arr[${newPos}] (${arr[newPos]}) > ${target}: bit ${bit} rejected; pos stays ${pos}.`,
          codeLines: CODE_LINES.acceptBit,
          stats: buildStats(pos, nextHigh, null),
          searchMeta: {
            low: pos,
            high: nextHigh,
            mid: newPos,
            candidateIndex: pos,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, pos, nextHigh),
            pointers: [{ name: 'pos', index: pos, role: 'candidate' }],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: makeFormula(bit, pos, newPos),
        })
      );
    }

    // Final verification at pos
    probes += 1;
    reads += 1;
    comparisons += 1;
    const isFound = arr[pos] === target;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.TARGET_COMPARE,
        state: arr,
        activeIds: [pos],
        comparisonIds: [pos],
        explanation: isFound
          ? `Verify final bit-assembled pos = ${pos}: arr[${pos}] == ${target}.`
          : `Verify final bit-assembled pos = ${pos}: arr[${pos}] (${arr[pos]}) != ${target}.`,
        codeLines: CODE_LINES.finalCheck,
        stats: buildStats(pos, pos, null),
        searchMeta: {
          low: pos,
          high: pos,
          mid: pos,
          probeIndex: pos,
          target,
          eliminatedIndices: getEliminatedOutsideRange(n, pos, pos),
          pointers: [{ name: 'pos', index: pos, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(0, pos, null),
      })
    );

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: isFound ? OperationType.FOUND : OperationType.NOT_FOUND,
        state: arr,
        finalizedIds: isFound ? [pos] : [],
        explanation: isFound
          ? `Final bit-assembled index pos = ${pos}: arr[${pos}] == ${target} (Found!).`
          : `Final bit-assembled index pos = ${pos}: arr[${pos}] (${arr[pos]}) != ${target}. Target absent.`,
        codeLines: CODE_LINES.finalCheck,
        stats: buildStats(pos, pos, isFound ? pos : null),
        searchMeta: {
          low: pos,
          high: pos,
          mid: pos,
          probeIndex: pos,
          foundIndex: isFound ? pos : null,
          target,
          eliminatedIndices: isFound ? getEliminatedOutsideRange(n, pos, pos) : makeSearchRange(0, n - 1),
          pointers: isFound ? [{ name: 'FOUND', index: pos, role: 'found' }] : [],
        },
        searchResult: isFound
          ? buildSearchResult({
              status: 'found',
              found: true,
              index: pos,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[pos],
            })
          : buildSearchResult({
              status: 'not-found',
              found: false,
              index: null,
              resultType: SearchResultType.NOT_FOUND,
              target,
              matchedValue: null,
            }),
        formula: makeFormula(0, pos, null),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(log n)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Early return if arr[pos] == target on an outer bit',
      averageNote: 'Fixed MSB-to-LSB bit loop of length ceil(log2 n)',
      worstNote: 'At most ceil(log2 n) bit tests',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Single index accumulator pos and bit counter',
    },
    explanation:
      'Meta Binary Search (One-Sided Binary Search) constructs the binary representation of the target index from MSB to LSB in O(log n) time and O(1) space.',
  },

  educationalDetails: {
    definition:
      'Meta Binary Search (One-Sided Binary Search) determines the binary bits of the target index one bit at a time from most significant bit to least significant bit.',
    coreIntuition:
      'Every index in [0..n-1] is an integer in binary. Testing whether turning on bit b stays within bounds and <= target builds the largest index pos with arr[pos] <= target.',
    howItWorks: [
      'Compute lg = number of bits needed to represent n - 1.',
      'Initialize accepted index pos = 0.',
      'For bit = lg - 1 down to 0: if arr[pos] == target return pos; test newPos = pos | (1 << bit).',
      'If newPos < n and arr[newPos] <= target, accept bit by setting pos = newPos.',
      'After all bits are decided, check arr[pos] == target.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Bitwise Index Assembly', description: 'Constructs index bits directly via pos | (1 << bit).' },
      { name: 'One-Sided Probing', description: 'Only ever advances pos forward, never moves backward.' },
    ],
    invariant:
      'At the end of bit b, pos holds the largest multiple of 2^b <= n - 1 with arr[pos] <= target (or 0 if arr[0] > target).',
    pseudocode: `function metaBinarySearch(arr, n, target):
  if n == 0: return -1
  lg = max(1, bit_length(n - 1))
  pos = 0
  for bit = lg - 1 down to 0:
    if arr[pos] == target: return pos
    newPos = pos | (1 << bit)
    if newPos < n and arr[newPos] <= target:
      pos = newPos
  return pos if arr[pos] == target else -1`,
    advantages: [
      'Demonstrates the direct connection between binary search and binary Lifting / Fenwick tree index traversal.',
    ],
    limitations: [
      'Educational variant; performs slightly more probes in practice when target is at index 0 unless early-exit check is included.',
    ],
    commonMistakes: [
      'Computing lg = bit_length(n) instead of bit_length(n - 1) and probing past n unnecessarily.',
      'Forgetting the n == 1 case where n - 1 == 0.',
    ],
    useCases: [
      'Fenwick (Binary Indexed) Tree prefix-sum lower_bound lifting and bitwise search education.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search',
      'Uniform Binary Search',
    ],
    comparisonWithOthers:
      'Whereas standard Binary Search maintains two moving bounds [low..high], Meta Binary Search grows a single base index pos monotonically by testing powers of two.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
