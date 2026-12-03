/**
 * @file boundarySearchHelpers.js
 * Shared parameterized frame generators for Batch D boundary searching adapters:
 * - First / Last Occurrence Search
 * - Lower / Upper Bound
 */

import { OperationType } from '../../engine/types.js';
import { buildSearchResult, SearchResultType } from '../../engine/searchingContract.js';
import {
  buildEmptySearchFrames,
  createSearchFrame,
  getEliminatedOutsideRange,
  makeSearchRange,
} from './searchingAdapterHelpers.js';

export function generateOccurrenceFrames(arr, target, mode, codeLines) {
  const n = arr.length;
  const isFirst = mode === 'first';
  const resultType = isFirst ? SearchResultType.FIRST_OCCURRENCE : SearchResultType.LAST_OCCURRENCE;

  if (n === 0) {
    return buildEmptySearchFrames({
      target,
      resultType,
      isBoundary: false,
      codeLinesInit: codeLines.init,
      codeLinesDone: codeLines.done,
    });
  }

  const frames = [];
  let low = 0;
  let high = n - 1;
  let candidate = -1;
  let comparisons = 0;
  let reads = 0;
  let probes = 0;
  let iterations = 0;
  let rangeReductions = 0;
  let candidateUpdates = 0;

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
        candidateUpdates,
        resultIndex,
      },
    };
  };

  const makeFormula = (curLow, curHigh, mid = null) => ({
    title: isFirst ? 'First Occurrence Binary Search' : 'Last Occurrence Binary Search',
    expression: isFirst
      ? 'if arr[mid] == target: candidate = mid; high = mid - 1'
      : 'if arr[mid] == target: candidate = mid; low = mid + 1',
    substituted: `low=${curLow}, high=${curHigh}${mid !== null ? `, mid=${mid}` : ''}, best candidate=${candidate >= 0 ? candidate : 'none'}`,
    note: isFirst
      ? 'Does not stop on first hit: records candidate and tightens high = mid - 1 to inspect earlier duplicates.'
      : 'Does not stop on first hit: records candidate and tightens low = mid + 1 to inspect later duplicates.',
  });

  frames.push(
    createSearchFrame({
      stepIndex: 0,
      operationType: OperationType.INIT,
      state: arr,
      activeIds: makeSearchRange(low, high),
      explanation: `Initialize ${isFirst ? 'First' : 'Last'} Occurrence Search for target ${target} on [0..${n - 1}].`,
      codeLines: codeLines.init,
      stats: buildStats(low, high, null),
      searchMeta: {
        low,
        high,
        mid: null,
        candidateIndex: null,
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
        resultType,
        target,
        matchedValue: null,
      }),
      formula: makeFormula(low, high),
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
        candidateIds: candidate >= 0 ? [candidate] : [],
        explanation: `Iteration ${iterations}: probe mid = ${mid} (arr[${mid}] = ${arr[mid]}), current best candidate = ${candidate >= 0 ? candidate : 'none'}.`,
        codeLines: codeLines.probe,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid,
          probeIndex: mid,
          candidateIndex: candidate >= 0 ? candidate : null,
          target,
          eliminatedIndices: eliminated,
          pointers: [
            { name: 'low', index: low, role: 'low' },
            { name: 'mid', index: mid, role: 'mid' },
            { name: 'high', index: high, role: 'high' },
            ...(candidate >= 0 ? [{ name: 'cand', index: candidate, role: 'candidate' }] : []),
          ],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(low, high, mid),
      })
    );

    comparisons += 1;
    if (arr[mid] === target) {
      candidate = mid;
      candidateUpdates += 1;
      if (isFirst) high = mid - 1;
      else low = mid + 1;
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.CANDIDATE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          candidateIds: [candidate],
          explanation: `Match at mid=${mid}: updated best candidate = ${candidate}, continuing ${isFirst ? 'leftward' : 'rightward'} on [${low}..${high}] for ${isFirst ? 'earlier' : 'later'} duplicates.`,
          codeLines: codeLines.onMatch,
          stats: buildStats(low, high, candidate),
          searchMeta: {
            low,
            high,
            mid,
            candidateIndex: candidate,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, low, high),
            pointers: [
              { name: 'cand', index: candidate, role: 'candidate' },
              ...(low <= high
                ? [
                    { name: 'low', index: low, role: 'low' },
                    { name: 'high', index: high, role: 'high' },
                  ]
                : []),
            ],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: true,
            index: candidate,
            resultType,
            target,
            matchedValue: arr[candidate],
          }),
          formula: makeFormula(low, high, mid),
        })
      );
    } else {
      if (arr[mid] < target) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [mid],
          candidateIds: candidate >= 0 ? [candidate] : [],
          explanation: `arr[${mid}] (${arr[mid]}) ${arr[mid] < target ? '<' : '>'} ${target}: narrowed active interval to [${low}..${high}].`,
          codeLines: arr[mid] < target ? codeLines.goRight : codeLines.goLeft,
          stats: buildStats(low, high, candidate >= 0 ? candidate : null),
          searchMeta: {
            low,
            high,
            mid: null,
            candidateIndex: candidate >= 0 ? candidate : null,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, low, high),
            pointers: [
              ...(candidate >= 0 ? [{ name: 'cand', index: candidate, role: 'candidate' }] : []),
              ...(low <= high
                ? [
                    { name: 'low', index: low, role: 'low' },
                    { name: 'high', index: high, role: 'high' },
                  ]
                : []),
            ],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: candidate >= 0,
            index: candidate >= 0 ? candidate : null,
            resultType,
            target,
            matchedValue: candidate >= 0 ? arr[candidate] : null,
          }),
          formula: makeFormula(low, high),
        })
      );
    }
  }

  const isFound = candidate >= 0;
  frames.push(
    createSearchFrame({
      stepIndex: frames.length,
      operationType: isFound ? OperationType.FOUND : OperationType.NOT_FOUND,
      state: arr,
      finalizedIds: isFound ? [candidate] : [],
      explanation: isFound
        ? `${isFirst ? 'First' : 'Last'} occurrence of ${target} confirmed at index ${candidate}.`
        : `Interval exhausted with no candidate found. Target ${target} is absent.`,
      codeLines: codeLines.done,
      stats: buildStats(isFound ? candidate : low, isFound ? candidate : high, isFound ? candidate : null),
      searchMeta: {
        low,
        high,
        mid: null,
        candidateIndex: isFound ? candidate : null,
        foundIndex: isFound ? candidate : null,
        target,
        eliminatedIndices: isFound ? getEliminatedOutsideRange(n, candidate, candidate) : makeSearchRange(0, n - 1),
        pointers: isFound ? [{ name: isFirst ? 'FIRST' : 'LAST', index: candidate, role: 'found' }] : [],
      },
      searchResult: isFound
        ? buildSearchResult({
            status: 'found',
            found: true,
            index: candidate,
            resultType,
            target,
            matchedValue: arr[candidate],
          })
        : buildSearchResult({
            status: 'not-found',
            found: false,
            index: null,
            resultType: SearchResultType.NOT_FOUND,
            target,
            matchedValue: null,
          }),
      formula: makeFormula(low, high),
    })
  );

  return frames;
}

export function generateBoundFrames(arr, target, mode, codeLines) {
  const n = arr.length;
  const isLower = mode === 'lower';

  if (n === 0) {
    return buildEmptySearchFrames({
      target,
      resultType: SearchResultType.INSERTION_BOUNDARY,
      isBoundary: true,
      codeLinesInit: codeLines.init,
      codeLinesDone: codeLines.done,
    });
  }

  const frames = [];
  let low = 0;
  let high = n;
  let comparisons = 0;
  let reads = 0;
  let probes = 0;
  let iterations = 0;
  let rangeReductions = 0;
  let candidateUpdates = 0;

  const buildStats = (curLow, curHigh, resultIndex = null) => {
    const remaining = Math.max(0, Math.min(n, curHigh) - curLow);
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
        candidateUpdates,
        resultIndex,
      },
    };
  };

  const makeFormula = (curLow, curHigh, mid = null) => ({
    title: isLower ? 'Lower Bound Half-Open [low, high)' : 'Upper Bound Half-Open [low, high)',
    expression: isLower
      ? 'first i in [0..n] with arr[i] >= target (if arr[mid] < target: low = mid + 1; else high = mid)'
      : 'first i in [0..n] with arr[i] > target (if arr[mid] <= target: low = mid + 1; else high = mid)',
    substituted: `half-open [low=${curLow}, high=${curHigh})${mid !== null ? `, mid=${mid}` : ''}`,
    note: `Supports returning n (${n}) when all elements are ${isLower ? '<' : '<='} ${target}.`,
  });

  frames.push(
    createSearchFrame({
      stepIndex: 0,
      operationType: OperationType.INIT,
      state: arr,
      activeIds: makeSearchRange(0, n - 1),
      explanation: `Initialize ${isLower ? 'Lower Bound' : 'Upper Bound'} on half-open interval [low=0, high=${n}) for target ${target}.`,
      codeLines: codeLines.init,
      stats: buildStats(low, high, null),
      searchMeta: {
        low,
        high,
        halfOpen: true,
        mid: null,
        insertionIndex: null,
        target,
        eliminatedIndices: [],
        pointers: [{ name: 'low', index: 0, role: 'low' }],
      },
      searchResult: buildSearchResult({
        status: 'pending',
        found: false,
        insertionIndex: null,
        resultType: SearchResultType.INSERTION_BOUNDARY,
        target,
        matchedValue: null,
      }),
      formula: makeFormula(low, high),
    })
  );

  while (low < high) {
    iterations += 1;
    const mid = low + Math.floor((high - low) / 2);
    probes += 1;
    reads += 1;
    const activeEnd = Math.min(n - 1, high - 1);
    const eliminated = getEliminatedOutsideRange(n, low, activeEnd);

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.PROBE,
        state: arr,
        activeIds: makeSearchRange(low, activeEnd),
        explanation: `Half-open [low=${low}, high=${high}): probe mid = ${mid} (arr[${mid}] = ${arr[mid]}).`,
        codeLines: codeLines.probe,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          halfOpen: true,
          mid,
          probeIndex: mid,
          insertionIndex: null,
          target,
          eliminatedIndices: eliminated,
          pointers: [
            { name: 'low', index: low, role: 'low' },
            { name: 'mid', index: mid, role: 'mid' },
            ...(high < n ? [{ name: 'high', index: high, role: 'high' }] : []),
          ],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          insertionIndex: null,
          resultType: SearchResultType.INSERTION_BOUNDARY,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(low, high, mid),
      })
    );

    comparisons += 1;
    const moveRight = isLower ? arr[mid] < target : arr[mid] <= target;
    if (moveRight) {
      low = mid + 1;
    } else {
      high = mid;
      candidateUpdates += 1;
    }
    rangeReductions += 1;

    const nextActiveEnd = Math.min(n - 1, high - 1);
    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: moveRight ? OperationType.RANGE_UPDATE : OperationType.CANDIDATE_UPDATE,
        state: arr,
        activeIds: makeSearchRange(low, nextActiveEnd),
        comparisonIds: [mid],
        candidateIds: !moveRight && high < n ? [high] : [],
        explanation: moveRight
          ? `arr[${mid}] (${arr[mid]}) ${isLower ? '<' : '<='} ${target}: boundary must be > ${mid}; set low = ${low}.`
          : `arr[${mid}] (${arr[mid]}) ${isLower ? '>=' : '>'} ${target}: ${mid} is a valid candidate boundary; set high = ${high}.`,
        codeLines: moveRight ? codeLines.moveRight : codeLines.moveLeft,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          halfOpen: true,
          mid: null,
          insertionIndex: !moveRight ? high : null,
          target,
          eliminatedIndices: getEliminatedOutsideRange(n, low, nextActiveEnd),
          pointers: [
            ...(low < n ? [{ name: 'low', index: low, role: 'low' }] : []),
            ...(high < n && high !== low ? [{ name: 'high', index: high, role: 'high' }] : []),
          ],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          insertionIndex: null,
          resultType: SearchResultType.INSERTION_BOUNDARY,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(low, high),
      })
    );
  }

  const matchedVal = low < n ? arr[low] : null;
  const exactPresent = isLower && low < n && arr[low] === target;

  frames.push(
    createSearchFrame({
      stepIndex: frames.length,
      operationType: OperationType.BOUNDARY_FOUND,
      state: arr,
      finalizedIds: low < n ? [low] : [],
      explanation:
        low === n
          ? `Converged at low == high == ${n}: all elements are ${isLower ? '<' : '<='} ${target}, so insertion boundary is n = ${n}.`
          : `Converged at insertion boundary index ${low} (arr[${low}] = ${arr[low]} is the first element ${isLower ? '>=' : '>'} ${target}).`,
      codeLines: codeLines.done,
      stats: buildStats(low, high, low),
      searchMeta: {
        low,
        high,
        halfOpen: true,
        mid: null,
        insertionIndex: low,
        target,
        eliminatedIndices: [],
        pointers: low < n ? [{ name: 'BOUND', index: low, role: 'found' }] : [],
      },
      searchResult: buildSearchResult({
        status: 'boundary-found',
        found: exactPresent,
        insertionIndex: low,
        resultType: SearchResultType.INSERTION_BOUNDARY,
        target,
        matchedValue: matchedVal,
      }),
      formula: makeFormula(low, high),
    })
  );

  return frames;
}
