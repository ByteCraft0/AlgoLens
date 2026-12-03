/**
 * @file jumpSearchAdapter.js
 * Jump Search Adapter for AlgoLens Phase 02.1 (Batch B).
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
import cSourceRaw from '../../../implementations/c/jump_search.c?raw';

const CPP_SOURCE = `#include <algorithm>
#include <cmath>
#include <vector>

int jumpSearch(const std::vector<int>& arr, int target, int blockSize = 0) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int step = blockSize >= 1 ? blockSize : std::max(1, static_cast<int>(std::sqrt(n)));
    int stride = step;
    int prev = 0;

    while (arr[std::min(step, n) - 1] < target) {
        prev = step;
        step += stride;
        if (prev >= n) return -1;
    }

    int limit = std::min(step, n);
    for (int i = prev; i < limit; i++) {
        if (arr[i] == target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}`;

const JS_SOURCE = `function jumpSearch(arr, target, blockSize = 0) {
    const n = arr.length;
    if (n === 0) return -1;
    const stride = blockSize >= 1 ? blockSize : Math.max(1, Math.floor(Math.sqrt(n)));
    let step = stride;
    let prev = 0;

    while (arr[Math.min(step, n) - 1] < target) {
        prev = step;
        step += stride;
        if (prev >= n) return -1;
    }

    const limit = Math.min(step, n);
    for (let i = prev; i < limit; i++) {
        if (arr[i] === target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}`;

const PYTHON_SOURCE = `import math

def jump_search(arr, target, block_size=0):
    n = len(arr)
    if n == 0:
        return -1
    stride = block_size if block_size >= 1 else max(1, math.isqrt(n))
    step = stride
    prev = 0

    while arr[min(step, n) - 1] < target:
        prev = step
        step += stride
        if prev >= n:
            return -1

    for i in range(prev, min(step, n)):
        if arr[i] == target:
            return i
        if arr[i] > target:
            return -1
    return -1`;

const JAVA_SOURCE = `public class JumpSearch {
    public static int jumpSearch(int[] arr, int target, int blockSize) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int stride = blockSize >= 1 ? blockSize : Math.max(1, (int) Math.sqrt(n));
        int step = stride;
        int prev = 0;

        while (arr[Math.min(step, n) - 1] < target) {
            prev = step;
            step += stride;
            if (prev >= n) return -1;
        }

        int limit = Math.min(step, n);
        for (int i = prev; i < limit; i++) {
            if (arr[i] == target) return i;
            if (arr[i] > target) return -1;
        }
        return -1;
    }

    public static int jumpSearch(int[] arr, int target) {
        return jumpSearch(arr, target, 0);
    }
}`;

const CODE_LINES = {
  init: { c: 11, cpp: 5, javascript: 1, python: 3, java: 2 },
  jumpProbe: { c: 25, cpp: 12, javascript: 8, python: 11, java: 9 },
  blockJump: { c: 27, cpp: 14, javascript: 10, python: 13, java: 11 },
  linearProbe: { c: 35, cpp: 19, javascript: 15, python: 17, java: 16 },
  found: { c: 37, cpp: 20, javascript: 16, python: 19, java: 17 },
  notFound: { c: 43, cpp: 23, javascript: 19, python: 22, java: 20 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  supportsBlockSize: true,
  restrictionNote:
    'Requires ascending sorted input. Default jump stride is floor(sqrt(n)); optional blockSize overrides it.',
};

function buildJumpBlocks(arr, stride, activeBlockIdx, phase, eliminatedUpTo = -1) {
  const n = arr.length;
  const blocks = [];
  for (let start = 0, idx = 0; start < n; start += stride, idx += 1) {
    const end = Math.min(n - 1, start + stride - 1);
    blocks.push({
      id: idx,
      label: `Block ${idx}`,
      start,
      end,
      endValue: arr[end],
      status:
        idx === activeBlockIdx
          ? phase === 'found'
            ? 'found'
            : 'active'
          : end <= eliminatedUpTo
            ? 'eliminated'
            : 'pending',
    });
  }
  return blocks;
}

export const jumpSearchAdapter = {
  id: 'jump-search',
  name: 'Jump Search',
  category: 'Searching',
  subCategory: 'Block & Range Search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.RANGE_DISTRIBUTION,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Jumps ahead across fixed sorted blocks of size m (default floor(sqrt(n))) until the block boundary meets or exceeds target, then linearly scans that single block.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 56, blockSize: 3 },
  presets: buildStandardSearchPresets({ sorted: true }),
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: true,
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
        extraCustomStats: { blockJumps: 0 },
      });
    }

    const defaultStride = Math.max(1, Math.floor(Math.sqrt(n)));
    const stride =
      Number.isInteger(Number(input?.blockSize)) && Number(input?.blockSize) >= 1
        ? Math.min(n, Number(input.blockSize))
        : defaultStride;

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;
    let blockJumps = 0;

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
          blockJumps,
          resultIndex,
        },
      };
    };

    const makeFormula = (phaseLabel, prev, step) => ({
      title: 'Jump Search Block Stride',
      expression: 'optimal blockSize = floor(sqrt(n))',
      substituted: `n = ${n}, stride m = ${stride} (default floor(sqrt(${n})) = ${defaultStride}); window = [${prev}..${Math.min(step, n) - 1}]`,
      note: phaseLabel,
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Jump Search for target ${target} with block stride m = ${stride}.`,
        codeLines: CODE_LINES.init,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'prev', index: 0, role: 'low' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        searchBlocks: {
          mode: 'jump',
          phase: 'block-jump',
          blockSize: stride,
          activeBlockIndex: 0,
          blocks: buildJumpBlocks(arr, stride, 0, 'jump'),
        },
        formula: makeFormula('Phase 1: Jump across block end boundaries.', 0, stride),
      })
    );

    let prev = 0;
    let step = stride;

    while (prev < n) {
      const jumpIdx = Math.min(step, n) - 1;
      const blockIdx = Math.floor(prev / stride);
      iterations += 1;
      probes += 1;
      reads += 1;
      const eliminated = getEliminatedOutsideRange(n, prev, n - 1);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(prev, n - 1),
          explanation: `Probe block ${blockIdx} end index ${jumpIdx}: arr[${jumpIdx}] = ${arr[jumpIdx]}.`,
          codeLines: CODE_LINES.jumpProbe,
          stats: buildStats(prev, n - 1, null),
          searchMeta: {
            low: prev,
            high: n - 1,
            mid: jumpIdx,
            probeIndex: jumpIdx,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'prev', index: prev, role: 'low' },
              { name: 'end', index: jumpIdx, role: 'probe' },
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
          searchBlocks: {
            mode: 'jump',
            phase: 'block-jump',
            blockSize: stride,
            activeBlockIndex: blockIdx,
            blocks: buildJumpBlocks(arr, stride, blockIdx, 'jump', prev - 1),
          },
          formula: makeFormula(`Checking block ${blockIdx} boundary arr[${jumpIdx}] vs ${target}.`, prev, step),
        })
      );

      comparisons += 1;
      const needJump = arr[jumpIdx] < target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(prev, n - 1),
          comparisonIds: [jumpIdx],
          explanation: needJump
            ? `arr[${jumpIdx}] (${arr[jumpIdx]}) < ${target}: entire block [${prev}..${jumpIdx}] eliminated; jumping forward.`
            : `arr[${jumpIdx}] (${arr[jumpIdx]}) >= ${target}: target (if present) must lie in block [${prev}..${jumpIdx}].`,
          codeLines: CODE_LINES.jumpProbe,
          stats: buildStats(prev, n - 1, null),
          searchMeta: {
            low: prev,
            high: n - 1,
            mid: jumpIdx,
            probeIndex: jumpIdx,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'prev', index: prev, role: 'low' },
              { name: 'end', index: jumpIdx, role: 'probe' },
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
          searchBlocks: {
            mode: 'jump',
            phase: needJump ? 'block-jump' : 'linear-scan',
            blockSize: stride,
            activeBlockIndex: blockIdx,
            blocks: buildJumpBlocks(arr, stride, blockIdx, 'jump', prev - 1),
          },
          formula: makeFormula(
            needJump ? 'Jumping to next block.' : 'Transitioning to linear refinement inside active block.',
            prev,
            step
          ),
        })
      );

      if (!needJump) {
        break;
      }

      prev = step;
      step += stride;
      blockJumps += 1;
      rangeReductions += 1;

      if (prev >= n) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.NOT_FOUND,
            state: arr,
            explanation: `Jumped past array end (prev = ${prev} >= ${n}). Target ${target} is absent.`,
            codeLines: CODE_LINES.blockJump,
            stats: buildStats(n, n - 1, null),
            searchMeta: {
              low: n,
              high: n - 1,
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
            searchBlocks: {
              mode: 'jump',
              phase: 'complete',
              blockSize: stride,
              activeBlockIndex: null,
              blocks: buildJumpBlocks(arr, stride, -1, 'done', n - 1),
            },
            formula: makeFormula('All blocks exceeded target.', prev, step),
          })
        );
        return frames;
      }

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.BLOCK_JUMP,
          state: arr,
          activeIds: makeSearchRange(prev, n - 1),
          explanation: `Block jump #${blockJumps}: advanced active range to [${prev}..${n - 1}].`,
          codeLines: CODE_LINES.blockJump,
          stats: buildStats(prev, n - 1, null),
          searchMeta: {
            low: prev,
            high: n - 1,
            mid: null,
            target,
            eliminatedIndices: makeSearchRange(0, prev - 1),
            pointers: [{ name: 'prev', index: prev, role: 'low' }],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          searchBlocks: {
            mode: 'jump',
            phase: 'block-jump',
            blockSize: stride,
            activeBlockIndex: Math.floor(prev / stride),
            blocks: buildJumpBlocks(arr, stride, Math.floor(prev / stride), 'jump', prev - 1),
          },
          formula: makeFormula(`Advanced to block ${Math.floor(prev / stride)}.`, prev, step),
        })
      );
    }

    // Phase 2: Linear refinement inside block [prev .. limit - 1]
    const limit = Math.min(step, n);
    const activeBlockIdx = Math.floor(prev / stride);
    rangeReductions += 1;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.RANGE_UPDATE,
        state: arr,
        activeIds: makeSearchRange(prev, limit - 1),
        explanation: `Phase 2 — Linear Refinement: scanning candidate block ${activeBlockIdx} [${prev}..${limit - 1}].`,
        codeLines: CODE_LINES.linearProbe,
        stats: buildStats(prev, limit - 1, null),
        searchMeta: {
          low: prev,
          high: limit - 1,
          mid: null,
          target,
          eliminatedIndices: getEliminatedOutsideRange(n, prev, limit - 1),
          pointers: [
            { name: 'low', index: prev, role: 'low' },
            { name: 'high', index: limit - 1, role: 'high' },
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
        searchBlocks: {
          mode: 'jump',
          phase: 'linear-scan',
          blockSize: stride,
          activeBlockIndex: activeBlockIdx,
          blocks: buildJumpBlocks(arr, stride, activeBlockIdx, 'scan', prev - 1),
        },
        formula: makeFormula(`Refining linearly inside [${prev}..${limit - 1}].`, prev, limit),
      })
    );

    for (let i = prev; i < limit; i++) {
      iterations += 1;
      probes += 1;
      reads += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(i, limit - 1),
          explanation: `Linear refinement probe at index ${i}: arr[${i}] = ${arr[i]}.`,
          codeLines: CODE_LINES.linearProbe,
          stats: buildStats(i, limit - 1, null),
          searchMeta: {
            low: i,
            high: limit - 1,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, i, limit - 1),
            pointers: [
              { name: 'i', index: i, role: 'probe' },
              { name: 'high', index: limit - 1, role: 'high' },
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
          searchBlocks: {
            mode: 'jump',
            phase: 'linear-scan',
            blockSize: stride,
            activeBlockIndex: activeBlockIdx,
            blocks: buildJumpBlocks(arr, stride, activeBlockIdx, 'scan', prev - 1),
          },
          formula: makeFormula(`Scanning index ${i} in [${prev}..${limit - 1}].`, prev, limit),
        })
      );

      comparisons += 1;
      const isEq = arr[i] === target;
      const isGreater = arr[i] > target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(i, limit - 1),
          comparisonIds: [i],
          explanation: isEq
            ? `arr[${i}] (${arr[i]}) == ${target}: target found!`
            : isGreater
              ? `arr[${i}] (${arr[i]}) > ${target}: remaining sorted elements exceed target; terminating.`
              : `arr[${i}] (${arr[i]}) < ${target}: advancing to ${i + 1}.`,
          codeLines: isEq ? CODE_LINES.found : CODE_LINES.linearProbe,
          stats: buildStats(i, limit - 1, null),
          searchMeta: {
            low: i,
            high: limit - 1,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, i, limit - 1),
            pointers: [{ name: 'i', index: i, role: 'probe' }],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          searchBlocks: {
            mode: 'jump',
            phase: 'linear-scan',
            blockSize: stride,
            activeBlockIndex: activeBlockIdx,
            blocks: buildJumpBlocks(arr, stride, activeBlockIdx, 'scan', prev - 1),
          },
          formula: makeFormula(`Comparing arr[${i}] with ${target}.`, prev, limit),
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [i],
            explanation: `Target ${target} found at index ${i} (${blockJumps} jump(s), ${probes} total probe(s)).`,
            codeLines: CODE_LINES.found,
            stats: buildStats(i, i, i),
            searchMeta: {
              low: i,
              high: i,
              mid: i,
              probeIndex: i,
              foundIndex: i,
              target,
              eliminatedIndices: getEliminatedOutsideRange(n, i, i),
              pointers: [{ name: 'FOUND', index: i, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: i,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[i],
            }),
            searchBlocks: {
              mode: 'jump',
              phase: 'found',
              blockSize: stride,
              activeBlockIndex: activeBlockIdx,
              blocks: buildJumpBlocks(arr, stride, activeBlockIdx, 'found', prev - 1),
            },
            formula: makeFormula(`Found target at index ${i}.`, prev, limit),
          })
        );
        return frames;
      }

      if (isGreater) {
        break;
      }
      rangeReductions += 1;
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Target ${target} is not present in candidate block [${prev}..${limit - 1}].`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(limit, limit - 1, null),
        searchMeta: {
          low: limit,
          high: limit - 1,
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
        searchBlocks: {
          mode: 'jump',
          phase: 'complete',
          blockSize: stride,
          activeBlockIndex: null,
          blocks: buildJumpBlocks(arr, stride, -1, 'done', n - 1),
        },
        formula: makeFormula('Candidate block exhausted.', prev, limit),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(sqrt(n))',
      worst: 'O(sqrt(n))',
      bestNote: 'Target matches at first block boundary or index 0',
      averageNote: 'About n/m jumps + m/2 linear probes; minimized at m = sqrt(n)',
      worstNote: 'At most n/m + m - 1 probes = 2*sqrt(n) - 1',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar step/prev indices',
    },
    explanation:
      'Minimizing f(m) = n/m + m by calculus (df/dm = -n/m^2 + 1 = 0) gives optimal block stride m = sqrt(n), yielding O(sqrt(n)) worst-case time and O(1) space.',
  },

  educationalDetails: {
    definition:
      'Jump Search searches an ascending sorted array in two phases: first leaping forward by fixed block stride m (default floor(sqrt(n))), then linearly scanning only the single candidate block.',
    coreIntuition:
      'Instead of checking every element (O(n)) or jumping arbitrarily (O(log n) Binary Search), leaping by sqrt(n) bounds both the number of jumps and the linear scan length to sqrt(n).',
    howItWorks: [
      'Choose block stride m (optimal default floor(sqrt(n))).',
      'Jump forward across block ends (min(step, n) - 1) while arr[end] < target.',
      'Once arr[end] >= target, target can only exist in the current block [prev .. min(step, n) - 1].',
      'Perform a linear scan inside that block, stopping early if arr[i] > target.',
    ],
    inputRequirements: 'Requires an ascending sorted array.',
    properties: [
      { name: 'Optimal Stride m = sqrt(n)', description: 'Balances jump steps (n/m) and linear scan steps (m).' },
      { name: 'Forward-Only Jumping', description: 'Useful when backward random jumps are costly (e.g. jump-friendly sequential storage).' },
      { name: 'Partial Tail Block Safe', description: 'Clamps final block end to n - 1 when n is not divisible by m.' },
    ],
    invariant:
      'Whenever prev advances to step, every element in arr[0..prev - 1] is strictly less than target.',
    pseudocode: `function jumpSearch(arr, n, target, m = floor(sqrt(n))):
  prev = 0, step = m
  while arr[min(step, n) - 1] < target:
    prev = step
    step = step + m
    if prev >= n: return -1
  for i = prev to min(step, n) - 1:
    if arr[i] == target: return i
    if arr[i] > target: return -1
  return -1`,
    advantages: [
      'Faster than Linear Search O(n) while keeping sequential forward traversal.',
      'Only steps backward at most once (during linear refinement).',
    ],
    limitations: [
      'Asymptotically slower than Binary Search O(log n) on random-access arrays.',
    ],
    commonMistakes: [
      'Accessing arr[step - 1] without clamping step to n on the final partial block.',
      'Setting m = 0 when n = 0 or failing to guard n = 0.',
    ],
    useCases: [
      'Systems where backward seeks are expensive compared to forward skips.',
      'Teaching optimal trade-off balancing via calculus (m = sqrt(n)).',
    ],
    relatedAlgorithms: [
      'Indexed Sequential Search (precomputes an explicit block index table)',
      'Exponential Search (replaces fixed stride with exponentially growing strides)',
    ],
    comparisonWithOthers:
      'Jump Search bridges Linear Search O(n) and Binary Search O(log n) with O(sqrt(n)) worst-case complexity.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
