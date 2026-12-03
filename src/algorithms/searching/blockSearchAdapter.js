/**
 * @file blockSearchAdapter.js
 * Indexed Sequential Search (Block Search) Adapter for AlgoLens Phase 02.1 (Batch C).
 * Explicitly separates index-table construction cost from lookup cost.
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
import cSourceRaw from '../../../implementations/c/block_search.c?raw';

const CPP_SOURCE = `#include <algorithm>
#include <cmath>
#include <vector>

struct BlockIndexEntry {
    int start;
    int end;
    int maxVal;
};

int blockSearch(const std::vector<int>& arr, int target, int blockSize = 0) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int bSize = blockSize >= 1 ? blockSize : std::max(1, static_cast<int>(std::sqrt(n)));
    int numBlocks = (n + bSize - 1) / bSize;

    std::vector<BlockIndexEntry> indexTable(numBlocks);
    for (int b = 0; b < numBlocks; b++) {
        int start = b * bSize;
        int end = std::min(start + bSize - 1, n - 1);
        indexTable[b] = {start, end, arr[end]};
    }

    int targetBlock = -1;
    for (int b = 0; b < numBlocks; b++) {
        if (target <= indexTable[b].maxVal) {
            targetBlock = b;
            break;
        }
    }
    if (targetBlock == -1) return -1;

    for (int i = indexTable[targetBlock].start; i <= indexTable[targetBlock].end; i++) {
        if (arr[i] == target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}`;

const JS_SOURCE = `function blockSearch(arr, target, blockSize = 0) {
    const n = arr.length;
    if (n === 0) return -1;
    const bSize = blockSize >= 1 ? blockSize : Math.max(1, Math.floor(Math.sqrt(n)));
    const indexTable = [];
    for (let start = 0; start < n; start += bSize) {
        const end = Math.min(start + bSize - 1, n - 1);
        indexTable.push({ start, end, maxVal: arr[end] });
    }

    let targetBlock = -1;
    for (let b = 0; b < indexTable.length; b++) {
        if (target <= indexTable[b].maxVal) {
            targetBlock = b;
            break;
        }
    }
    if (targetBlock === -1) return -1;

    const block = indexTable[targetBlock];
    for (let i = block.start; i <= block.end; i++) {
        if (arr[i] === target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}`;

const PYTHON_SOURCE = `import math

def block_search(arr, target, block_size=0):
    n = len(arr)
    if n == 0:
        return -1
    b_size = block_size if block_size >= 1 else max(1, math.isqrt(n))
    index_table = []
    for start in range(0, n, b_size):
        end = min(start + b_size - 1, n - 1)
        index_table.append((start, end, arr[end]))

    target_block = None
    for b, (start, end, max_val) in enumerate(index_table):
        if target <= max_val:
            target_block = (start, end)
            break
    if target_block is None:
        return -1

    for i in range(target_block[0], target_block[1] + 1):
        if arr[i] == target:
            return i
        if arr[i] > target:
            return -1
    return -1`;

const JAVA_SOURCE = `public class IndexedSequentialSearch {
    public static int blockSearch(int[] arr, int target, int blockSize) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int bSize = blockSize >= 1 ? blockSize : Math.max(1, (int) Math.sqrt(n));
        int numBlocks = (n + bSize - 1) / bSize;
        int[] starts = new int[numBlocks];
        int[] ends = new int[numBlocks];
        int[] maxVals = new int[numBlocks];

        for (int b = 0; b < numBlocks; b++) {
            starts[b] = b * bSize;
            ends[b] = Math.min(starts[b] + bSize - 1, n - 1);
            maxVals[b] = arr[ends[b]];
        }

        int targetBlock = -1;
        for (int b = 0; b < numBlocks; b++) {
            if (target <= maxVals[b]) {
                targetBlock = b;
                break;
            }
        }
        if (targetBlock == -1) return -1;

        for (int i = starts[targetBlock]; i <= ends[targetBlock]; i++) {
            if (arr[i] == target) return i;
            if (arr[i] > target) return -1;
        }
        return -1;
    }

    public static int blockSearch(int[] arr, int target) {
        return blockSearch(arr, target, 0);
    }
}`;

const CODE_LINES = {
  init: { c: 17, cpp: 11, javascript: 1, python: 3, java: 2 },
  buildIndex: { c: 34, cpp: 19, javascript: 6, python: 9, java: 11 },
  scanIndex: { c: 44, cpp: 26, javascript: 13, python: 15, java: 19 },
  scanBlock: { c: 55, cpp: 34, javascript: 21, python: 21, java: 27 },
  found: { c: 57, cpp: 34, javascript: 22, python: 23, java: 27 },
  notFound: { c: 66, cpp: 37, javascript: 25, python: 26, java: 30 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  supportsBlockSize: true,
  restrictionNote:
    'Requires ascending sorted input; builds an O(n/b) index table before scanning one block.',
};

export const blockSearchAdapter = {
  id: 'block-search',
  name: 'Indexed Sequential Search',
  category: 'Searching',
  subCategory: 'Block & Index Search (Variant of Jump Search)',
  isVariant: true,
  variantOf: 'jump-search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.PREPROCESSING,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Builds an explicit block index table storing each block’s maximum key and span, probes the index table to isolate a single block, and scans that block sequentially.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 27, blockSize: 3 },
  presets: buildStandardSearchPresets({ sorted: true }),
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: true,
    searchFormula: false,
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
        extraCustomStats: {
          indexTableComparisons: 0,
          indexTableConstructionOps: 0,
        },
      });
    }

    const defaultBlock = Math.max(1, Math.floor(Math.sqrt(n)));
    const bSize =
      Number.isInteger(Number(input?.blockSize)) && Number(input?.blockSize) >= 1
        ? Math.min(n, Number(input.blockSize))
        : defaultBlock;

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;
    let indexTableComparisons = 0;
    let indexTableConstructionOps = 0;

    const indexTable = [];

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
          indexTableComparisons,
          indexTableConstructionOps,
          resultIndex,
        },
      };
    };

    const snapshotBlocks = (activeBlockIndex = null, phase = 'build') =>
      indexTable.map((blk, idx) => ({
        id: idx,
        label: `Block ${idx}`,
        start: blk.start,
        end: blk.end,
        maxVal: blk.maxVal,
        status:
          idx === activeBlockIndex
            ? phase === 'found'
              ? 'found'
              : 'active'
            : activeBlockIndex !== null && idx < activeBlockIndex
              ? 'eliminated'
              : 'pending',
      }));

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Indexed Sequential Search for target ${target} with block size b = ${bSize}. Step 1: build index table.`,
        codeLines: CODE_LINES.init,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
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
        searchBlocks: {
          mode: 'indexed',
          phase: 'build-index',
          blockSize: bSize,
          activeBlockIndex: null,
          blocks: [],
        },
      })
    );

    // Phase 1: Preprocessing - build index table
    for (let start = 0, b = 0; start < n; start += bSize, b += 1) {
      const end = Math.min(start + bSize - 1, n - 1);
      reads += 1;
      indexTableConstructionOps += 1;
      indexTable.push({ start, end, maxVal: arr[end] });

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.ALLOCATE,
          state: arr,
          activeIds: makeSearchRange(start, end),
          explanation: `Preprocessing (Index Table): recorded Block ${b} [${start}..${end}] with maxKey = arr[${end}] = ${arr[end]}.`,
          codeLines: CODE_LINES.buildIndex,
          stats: buildStats(0, n - 1, null),
          searchMeta: {
            low: 0,
            high: n - 1,
            mid: end,
            target,
            eliminatedIndices: [],
            pointers: [{ name: `B${b}max`, index: end, role: 'probe' }],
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
            mode: 'indexed',
            phase: 'build-index',
            blockSize: bSize,
            activeBlockIndex: b,
            blocks: snapshotBlocks(b, 'build'),
          },
        })
      );
    }

    // Phase 2: Index table lookup
    let targetBlock = -1;
    for (let b = 0; b < indexTable.length; b++) {
      const blk = indexTable[b];
      iterations += 1;
      probes += 1;
      indexTableComparisons += 1;
      comparisons += 1;
      const fits = target <= blk.maxVal;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(blk.start, n - 1),
          comparisonIds: [blk.end],
          explanation: fits
            ? `Index Table lookup Block ${b}: target (${target}) <= maxVal (${blk.maxVal}). Selected Block ${b} [${blk.start}..${blk.end}].`
            : `Index Table lookup Block ${b}: target (${target}) > maxVal (${blk.maxVal}). Skipping Block ${b}.`,
          codeLines: CODE_LINES.scanIndex,
          stats: buildStats(blk.start, n - 1, null),
          searchMeta: {
            low: blk.start,
            high: n - 1,
            mid: blk.end,
            probeIndex: blk.end,
            target,
            eliminatedIndices: makeSearchRange(0, blk.start - 1),
            pointers: [{ name: `B${b}`, index: blk.end, role: 'probe' }],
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
            mode: 'indexed',
            phase: 'index-lookup',
            blockSize: bSize,
            activeBlockIndex: b,
            blocks: snapshotBlocks(b, 'lookup'),
          },
        })
      );

      if (fits) {
        targetBlock = b;
        break;
      }
      rangeReductions += 1;
    }

    if (targetBlock === -1) {
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.NOT_FOUND,
          state: arr,
          explanation: `Target ${target} exceeds every block maximum in the index table. Target absent.`,
          codeLines: CODE_LINES.notFound,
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
            mode: 'indexed',
            phase: 'complete',
            blockSize: bSize,
            activeBlockIndex: null,
            blocks: snapshotBlocks(indexTable.length, 'done'),
          },
        })
      );
      return frames;
    }

    // Phase 3: Sequential scan inside selected block
    const blk = indexTable[targetBlock];
    rangeReductions += 1;
    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.RANGE_UPDATE,
        state: arr,
        activeIds: makeSearchRange(blk.start, blk.end),
        explanation: `Phase 3 — Sequential scan inside Block ${targetBlock} [${blk.start}..${blk.end}].`,
        codeLines: CODE_LINES.scanBlock,
        stats: buildStats(blk.start, blk.end, null),
        searchMeta: {
          low: blk.start,
          high: blk.end,
          mid: null,
          target,
          eliminatedIndices: getEliminatedOutsideRange(n, blk.start, blk.end),
          pointers: [
            { name: 'low', index: blk.start, role: 'low' },
            { name: 'high', index: blk.end, role: 'high' },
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
          mode: 'indexed',
          phase: 'linear-scan',
          blockSize: bSize,
          activeBlockIndex: targetBlock,
          blocks: snapshotBlocks(targetBlock, 'scan'),
        },
      })
    );

    for (let i = blk.start; i <= blk.end; i++) {
      iterations += 1;
      probes += 1;
      reads += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(i, blk.end),
          explanation: `Block scan probe index ${i}: arr[${i}] = ${arr[i]}.`,
          codeLines: CODE_LINES.scanBlock,
          stats: buildStats(i, blk.end, null),
          searchMeta: {
            low: i,
            high: blk.end,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, i, blk.end),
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
            mode: 'indexed',
            phase: 'linear-scan',
            blockSize: bSize,
            activeBlockIndex: targetBlock,
            blocks: snapshotBlocks(targetBlock, 'scan'),
          },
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
          activeIds: makeSearchRange(i, blk.end),
          comparisonIds: [i],
          explanation: isEq
            ? `arr[${i}] == ${target}: match confirmed!`
            : isGreater
              ? `arr[${i}] (${arr[i]}) > ${target}: target absent inside Block ${targetBlock}.`
              : `arr[${i}] (${arr[i]}) < ${target}: advancing to ${i + 1}.`,
          codeLines: isEq ? CODE_LINES.found : CODE_LINES.scanBlock,
          stats: buildStats(i, blk.end, null),
          searchMeta: {
            low: i,
            high: blk.end,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, i, blk.end),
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
            mode: 'indexed',
            phase: 'linear-scan',
            blockSize: bSize,
            activeBlockIndex: targetBlock,
            blocks: snapshotBlocks(targetBlock, 'scan'),
          },
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [i],
            explanation: `Target ${target} found at index ${i} (${indexTableConstructionOps} index build ops, ${indexTableComparisons} index table comparison(s)).`,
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
              mode: 'indexed',
              phase: 'found',
              blockSize: bSize,
              activeBlockIndex: targetBlock,
              blocks: snapshotBlocks(targetBlock, 'found'),
            },
          })
        );
        return frames;
      }

      if (isGreater) break;
      rangeReductions += 1;
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Block ${targetBlock} exhausted. Target ${target} is absent.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(blk.end + 1, blk.end, null),
        searchMeta: {
          low: blk.end + 1,
          high: blk.end,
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
          mode: 'indexed',
          phase: 'complete',
          blockSize: bSize,
          activeBlockIndex: null,
          blocks: snapshotBlocks(indexTable.length, 'done'),
        },
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1) lookup',
      average: 'O(n/b + b) lookup',
      worst: 'O(n/b + b) lookup (O(n/b) preprocessing)',
      bestNote: 'First block index matches and first element in block matches',
      averageNote: 'With optimal b = sqrt(n), lookup is O(sqrt(n))',
      worstNote: 'Building index table costs O(n/b) upfront + O(n/b + b) per query',
    },
    space: {
      auxiliary: 'O(n / b)',
      auxiliaryNote: 'Stores ceil(n / b) index-table entries (start, end, maxVal)',
    },
    explanation:
      'Indexed Sequential Search is NOT O(1): building the index table costs O(n/b) preprocessing operations and O(n/b) auxiliary space, and each query requires scanning up to n/b index entries plus up to b elements within the target block (O(sqrt(n)) when b = sqrt(n)).',
  },

  educationalDetails: {
    definition:
      'Indexed Sequential Search (Block Search) partitions a sorted array into blocks of size b, builds an auxiliary index table of each block’s boundaries and maximum key, searches the index table, and scans only the matching block.',
    coreIntuition:
      'Like a book’s chapter index, checking a small auxiliary table of block maxima lets you skip entire blocks before scanning sequentially inside the single relevant block.',
    howItWorks: [
      'Preprocessing: divide [0..n-1] into ceil(n / b) blocks and record { start, end, maxVal = arr[end] } in an index table.',
      'Lookup Step 1: scan the index table for the first block with target <= maxVal.',
      'Lookup Step 2: if found, linearly scan arr[start..end] stopping on match or when arr[i] > target.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array; optional blockSize >= 1.',
    properties: [
      { name: 'Preprocessing vs Lookup Separation', description: 'Explicitly distinguishes O(n/b) index construction from O(n/b + b) query comparisons.' },
      { name: 'Auxiliary Index Table', description: 'Requires O(n/b) extra memory (unlike Jump Search’s O(1) space).' },
    ],
    invariant:
      'Every block before the selected targetBlock has maxVal < target, so target can only reside in targetBlock.',
    pseudocode: `function blockSearch(arr, n, target, b):
  indexTable = [{start, end, maxVal: arr[end]} for each block of size b]
  for entry in indexTable:
    if target <= entry.maxVal:
      for i = entry.start to entry.end:
        if arr[i] == target: return i
        if arr[i] > target: return -1
      return -1
  return -1`,
    advantages: [
      'Natural conceptual bridge to database B-tree / ISAM block indexing.',
      'Index table can be reused across multiple queries on static data.',
    ],
    limitations: [
      'Requires O(n/b) preprocessing and O(n/b) auxiliary space.',
      'Still O(sqrt(n)) per query (when b = sqrt(n)), slower than Binary Search O(log n) for in-memory arrays.',
    ],
    commonMistakes: [
      'Claiming O(1) lookup without accounting for index-table traversal and in-block scanning.',
      'Forgetting to clamp the last block’s end index to n - 1.',
    ],
    useCases: [
      'Teaching disk/page-level index structures (ISAM) and separating preprocessing from query cost.',
    ],
    relatedAlgorithms: [
      'Jump Search (O(1)-space block jumping without an explicit index table)',
    ],
    comparisonWithOthers:
      'Jump Search uses O(1) auxiliary space by computing block ends on the fly, whereas Indexed Sequential Search materializes an explicit O(n/b) index table.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
