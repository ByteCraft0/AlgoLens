/**
 * @file binarySearchRecursiveAdapter.js
 * Recursive Binary Search Adapter for AlgoLens Phase 02.1 (Batch A).
 * Variant of Binary Search that captures authentic recursive call-stack frames
 * and progressive recursion tree nodes synchronized with ArrayVisualizer.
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
import cSourceRaw from '../../../implementations/c/binary_search_recursive.c?raw';

const CPP_SOURCE = `#include <vector>

int binarySearchRange(const std::vector<int>& arr, int low, int high, int target) {
    if (low > high) {
        return -1;
    }
    int mid = low + (high - low) / 2;
    if (arr[mid] == target) {
        return mid;
    }
    if (arr[mid] < target) {
        return binarySearchRange(arr, mid + 1, high, target);
    }
    return binarySearchRange(arr, low, mid - 1, target);
}

int binarySearchRecursive(const std::vector<int>& arr, int target) {
    if (arr.empty()) return -1;
    return binarySearchRange(arr, 0, static_cast<int>(arr.size()) - 1, target);
}`;

const JS_SOURCE = `function binarySearchRange(arr, low, high, target) {
    if (low > high) {
        return -1;
    }
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
        return mid;
    }
    if (arr[mid] < target) {
        return binarySearchRange(arr, mid + 1, high, target);
    }
    return binarySearchRange(arr, low, mid - 1, target);
}

function binarySearchRecursive(arr, target) {
    if (arr.length === 0) return -1;
    return binarySearchRange(arr, 0, arr.length - 1, target);
}`;

const PYTHON_SOURCE = `def binary_search_range(arr, low, high, target):
    if low > high:
        return -1
    mid = low + (high - low) // 2
    if arr[mid] == target:
        return mid
    if arr[mid] < target:
        return binary_search_range(arr, mid + 1, high, target)
    return binary_search_range(arr, low, mid - 1, target)

def binary_search_recursive(arr, target):
    if not arr:
        return -1
    return binary_search_range(arr, 0, len(arr) - 1, target)`;

const JAVA_SOURCE = `public class BinarySearchRecursive {
    private static int binarySearchRange(int[] arr, int low, int high, int target) {
        if (low > high) {
            return -1;
        }
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            return mid;
        }
        if (arr[mid] < target) {
            return binarySearchRange(arr, mid + 1, high, target);
        }
        return binarySearchRange(arr, low, mid - 1, target);
    }

    public static int binarySearchRecursive(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        return binarySearchRange(arr, 0, arr.length - 1, target);
    }
}`;

const CODE_LINES = {
  entry: { c: 25, cpp: 17, javascript: 15, python: 11, java: 16 },
  call: { c: 10, cpp: 3, javascript: 1, python: 1, java: 2 },
  baseEmpty: { c: 12, cpp: 5, javascript: 3, python: 3, java: 4 },
  probe: { c: 14, cpp: 7, javascript: 5, python: 4, java: 6 },
  found: { c: 16, cpp: 9, javascript: 7, python: 6, java: 8 },
  recurseRight: { c: 19, cpp: 12, javascript: 10, python: 8, java: 11 },
  recurseLeft: { c: 21, cpp: 14, javascript: 12, python: 9, java: 13 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'Requires ascending sorted array; recursive call stack consumes O(log n) auxiliary memory.',
};

export const binarySearchRecursiveAdapter = {
  id: 'binary-search-recursive',
  name: 'Recursive Binary Search',
  category: 'Searching',
  subCategory: 'Interval Search (Variant of Binary Search)',
  isVariant: true,
  variantOf: 'binary-search-iterative',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.RECURSIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Recursive divide-and-conquer variant of Binary Search that narrows [low..high] by pushing recursive stack frames and unwinding the result back to the caller.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 27 },
  presets: buildStandardSearchPresets({ sorted: true }),
  recursion: {
    hasRecursionTree: true,
    hasCallStack: true,
  },
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: false,
    searchFormula: true,
    recursionTree: true,
    callStack: true,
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
        codeLinesInit: CODE_LINES.entry,
        codeLinesDone: CODE_LINES.baseEmpty,
        extraCustomStats: { recursiveCalls: 0, maxRecursionDepth: 0 },
      });
    }

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;
    let recursiveCalls = 0;
    let maxDepthReached = 0;
    let maxActiveFrames = 0;
    let callCounter = 0;

    const callStack = [];
    const treeNodes = [];
    const treeNodeMap = new Map();
    let rootId = null;

    const cloneTree = () => ({
      rootId,
      nodes: treeNodes.map((node) => ({
        ...node,
        childIds: [...node.childIds],
        values: [...node.values],
      })),
    });

    const cloneStack = () =>
      callStack.map((frame) => ({
        ...frame,
        locals: { ...frame.locals },
      }));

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
          recursiveCalls,
          maxRecursionDepth: maxDepthReached,
          resultIndex,
        },
      };
    };

    const makeFormula = (low, high, mid = null) => ({
      title: 'Recursive Interval Bisection',
      expression: 'mid = low + floor((high - low) / 2)',
      substituted:
        mid !== null
          ? `mid = ${low} + floor((${high} - ${low}) / 2) = ${mid}`
          : `binarySearchRange(arr, ${low}, ${high}, ${target})`,
      note: 'Each recursive invocation adds one activation frame to the call stack (O(log n) depth).',
    });

    const makeRecursionPayload = (activeCallId, low, high, mid, locals) => ({
      algorithmType: 'divide-and-conquer',
      activeCallId,
      currentDepth: callStack.length > 0 ? callStack[callStack.length - 1].depth : 0,
      maxDepthReached,
      maxActiveFrames,
      activeBoundaries: low <= high ? { left: low, mid, right: high } : null,
      callStack: cloneStack(),
      tree: cloneTree(),
      auxiliary: null,
      locals,
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Recursive Binary Search for target ${target} on [0..${n - 1}].`,
        codeLines: CODE_LINES.entry,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [
            { name: 'low', index: 0, role: 'low' },
            { name: 'high', index: n - 1, role: 'high' },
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
        formula: makeFormula(0, n - 1, null),
        recursion: makeRecursionPayload(null, 0, n - 1, null, { target }),
      })
    );

    const searchRange = (low, high, depth, parentId, branch) => {
      recursiveCalls += 1;
      callCounter += 1;
      const callId = `bs-call-${callCounter}`;
      maxDepthReached = Math.max(maxDepthReached, depth);

      const isEmpty = low > high;
      const stackFrame = {
        callId,
        parentCallId: parentId,
        functionName: 'binarySearchRange',
        left: low,
        mid: null,
        right: high,
        depth,
        stage: isEmpty ? 'base-case' : 'active',
        isBaseCase: isEmpty,
        locals: { low, high, target },
      };
      callStack.push(stackFrame);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);

      const node = {
        id: callId,
        parentId,
        childIds: [],
        branch,
        functionName: 'binarySearchRange',
        left: low,
        mid: null,
        right: high,
        depth,
        status: isEmpty ? 'base-case' : 'active',
        isBaseCase: isEmpty,
        isEmptyRange: isEmpty,
        values: isEmpty ? [] : arr.slice(low, high + 1),
      };
      treeNodes.push(node);
      treeNodeMap.set(callId, node);
      if (!rootId) rootId = callId;
      if (parentId && treeNodeMap.has(parentId)) {
        treeNodeMap.get(parentId).childIds.push(callId);
      }

      const eliminated = getEliminatedOutsideRange(n, low, high);
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.CALL,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: isEmpty
            ? `Call binarySearchRange(low=${low}, high=${high}): base case low > high reached; returning -1.`
            : `Call binarySearchRange(low=${low}, high=${high}) at recursion depth ${depth}.`,
          codeLines: isEmpty ? CODE_LINES.baseEmpty : CODE_LINES.call,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: null,
            target,
            eliminatedIndices: eliminated,
            pointers: isEmpty
              ? []
              : [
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
          recursion: makeRecursionPayload(callId, low, high, null, { low, high, target }),
        })
      );

      if (isEmpty) {
        stackFrame.stage = 'return';
        node.status = 'completed';
        callStack.pop();
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.RETURN,
            state: arr,
            activeIds: [],
            explanation: `Return -1 from empty base case binarySearchRange(${low}, ${high}).`,
            codeLines: CODE_LINES.baseEmpty,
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
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(low, high, null),
            recursion: makeRecursionPayload(parentId, low, high, null, { returnVal: -1 }),
          })
        );
        return -1;
      }

      iterations += 1;
      const mid = low + Math.floor((high - low) / 2);
      stackFrame.mid = mid;
      stackFrame.locals.mid = mid;
      node.mid = mid;
      probes += 1;
      reads += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Depth ${depth}: probe mid = ${mid} (arr[${mid}] = ${arr[mid]}) within [${low}..${high}].`,
          codeLines: CODE_LINES.probe,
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
          formula: makeFormula(low, high, mid),
          recursion: makeRecursionPayload(callId, low, high, mid, { low, mid, high, target }),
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
            ? `Compare arr[${mid}] (${arr[mid]}) == target (${target}): match located!`
            : arr[mid] < target
              ? `Compare arr[${mid}] (${arr[mid]}) < target (${target}): recursing into right half [${mid + 1}..${high}].`
              : `Compare arr[${mid}] (${arr[mid]}) > target (${target}): recursing into left half [${low}..${mid - 1}].`,
          codeLines: isEq ? CODE_LINES.found : arr[mid] < target ? CODE_LINES.recurseRight : CODE_LINES.recurseLeft,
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
          formula: makeFormula(low, high, mid),
          recursion: makeRecursionPayload(callId, low, high, mid, { low, mid, high, target }),
        })
      );

      let result;
      if (isEq) {
        stackFrame.isBaseCase = true;
        node.isBaseCase = true;
        result = mid;
      } else {
        rangeReductions += 1;
        node.status = 'pending';
        if (arr[mid] < target) {
          result = searchRange(mid + 1, high, depth + 1, callId, 'right');
        } else {
          result = searchRange(low, mid - 1, depth + 1, callId, 'left');
        }
      }

      stackFrame.stage = 'return';
      node.status = 'completed';
      callStack.pop();

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RETURN,
          state: arr,
          activeIds: result >= 0 ? [result] : [],
          finalizedIds: result >= 0 ? [result] : [],
          explanation: `Unwind binarySearchRange(${low}, ${high}) -> returning ${result}.`,
          codeLines: isEq ? CODE_LINES.found : arr[mid] < target ? CODE_LINES.recurseRight : CODE_LINES.recurseLeft,
          stats: buildStats(low, high, result >= 0 ? result : null),
          searchMeta: {
            low,
            high,
            mid,
            probeIndex: mid,
            foundIndex: result >= 0 ? result : null,
            target,
            eliminatedIndices: result >= 0 ? getEliminatedOutsideRange(n, result, result) : makeSearchRange(0, n - 1),
            pointers: result >= 0 ? [{ name: 'FOUND', index: result, role: 'found' }] : [],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: result >= 0,
            index: result >= 0 ? result : null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: result >= 0 ? arr[result] : null,
          }),
          formula: makeFormula(low, high, mid),
          recursion: makeRecursionPayload(parentId, low, high, mid, { returnVal: result }),
        })
      );

      return result;
    };

    const finalIdx = searchRange(0, n - 1, 0, null, 'root');

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: finalIdx >= 0 ? OperationType.FOUND : OperationType.NOT_FOUND,
        state: arr,
        finalizedIds: finalIdx >= 0 ? [finalIdx] : [],
        explanation:
          finalIdx >= 0
            ? `Target ${target} found at index ${finalIdx} (${recursiveCalls} recursive call(s), max depth ${maxDepthReached}).`
            : `Target ${target} not found after ${recursiveCalls} recursive call(s) (max depth ${maxDepthReached}).`,
        codeLines: finalIdx >= 0 ? CODE_LINES.found : CODE_LINES.baseEmpty,
        stats: buildStats(finalIdx >= 0 ? finalIdx : 0, finalIdx >= 0 ? finalIdx : -1, finalIdx >= 0 ? finalIdx : null),
        searchMeta: {
          low: finalIdx >= 0 ? finalIdx : n,
          high: finalIdx >= 0 ? finalIdx : n - 1,
          mid: finalIdx >= 0 ? finalIdx : null,
          foundIndex: finalIdx >= 0 ? finalIdx : null,
          target,
          eliminatedIndices: finalIdx >= 0 ? getEliminatedOutsideRange(n, finalIdx, finalIdx) : makeSearchRange(0, n - 1),
          pointers: finalIdx >= 0 ? [{ name: 'FOUND', index: finalIdx, role: 'found' }] : [],
        },
        searchResult:
          finalIdx >= 0
            ? buildSearchResult({
                status: 'found',
                found: true,
                index: finalIdx,
                resultType: SearchResultType.EXACT_MATCH,
                target,
                matchedValue: arr[finalIdx],
              })
            : buildSearchResult({
                status: 'not-found',
                found: false,
                index: null,
                resultType: SearchResultType.NOT_FOUND,
                target,
                matchedValue: null,
              }),
        formula: makeFormula(0, n - 1, finalIdx >= 0 ? finalIdx : null),
        recursion: makeRecursionPayload(null, 0, n - 1, null, { result: finalIdx }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Target matches at initial root call mid',
      averageNote: 'Single root-to-leaf path of length O(log n)',
      worstNote: 'Recurses down to empty interval low > high',
    },
    space: {
      auxiliary: 'O(log n)',
      auxiliaryNote: 'Call stack stores up to floor(log2 n) + 1 activation frames',
    },
    explanation:
      'Recursive Binary Search performs the same comparisons along a single root-to-leaf path as Iterative Binary Search, but allocates O(log n) call-stack frames unless tail-call optimized.',
  },

  educationalDetails: {
    definition:
      'Recursive Binary Search is the divide-and-conquer recursive formulation of Binary Search, delegating the left or right sub-interval to a nested stack frame until matching or hitting low > high.',
    coreIntuition:
      'Unlike Merge Sort which branches into two recursive calls per node, Binary Search only recurses down one branch per level, creating a linear chain in the recursion tree of height O(log n).',
    howItWorks: [
      'Entry function invokes binarySearchRange(arr, 0, n - 1, target).',
      'Base case: if low > high, return -1 and unwind.',
      'Compute mid = low + floor((high - low) / 2) and inspect arr[mid].',
      'If arr[mid] == target, return mid; otherwise recurse on [mid + 1..high] or [low..mid - 1].',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Single-Path Recursion Tree', description: 'At most one child branch is taken at each depth.' },
      { name: 'O(log n) Stack Space', description: 'Unwinding stack frames pass the found index or -1 back to the root caller.' },
      { name: 'Variant of Binary Search', description: 'Direct recursive counterpart to Iterative Binary Search.' },
    ],
    invariant:
      'Every active stack frame (low, high) preserves the invariant that if target exists in arr, it lies in [low..high].',
    pseudocode: `function binarySearchRange(arr, low, high, target):
  if low > high: return -1
  mid = low + floor((high - low) / 2)
  if arr[mid] == target: return mid
  if arr[mid] < target:
    return binarySearchRange(arr, mid + 1, high, target)
  return binarySearchRange(arr, low, mid - 1, target)`,
    advantages: [
      'Cleanly expresses the divide-and-conquer recurrence T(n) = T(n/2) + O(1).',
      'Matches mathematical induction proofs directly.',
    ],
    limitations: [
      'Uses O(log n) stack frames (whereas Iterative Binary Search uses O(1) space).',
    ],
    commonMistakes: [
      'Forgetting the `return` keyword before the recursive call, discarding the found index during unwinding.',
      'Recursing on [low..mid] or [mid..high], causing infinite stack overflow when low == mid.',
    ],
    useCases: [
      'Teaching call-stack frames, base cases, and single-branch recursion trees.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search (O(1) space equivalent)',
      'First Occurrence Search / Last Occurrence Search',
    ],
    comparisonWithOthers:
      'While asymptotically O(log n) time just like Iterative Binary Search, the recursive form pays O(log n) call-stack memory unless the compiler performs tail-call elimination.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
