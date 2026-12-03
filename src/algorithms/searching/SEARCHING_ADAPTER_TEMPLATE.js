/**
 * @file SEARCHING_ADAPTER_TEMPLATE.js
 * Blueprint for integrating searching algorithms into AlgoLens Phase 02.1.
 *
 * IMPORTANT:
 * - Do NOT register this template as a live algorithm in ADAPTER_REGISTRY.
 * - Canonical C implementations live in `implementations/c/<algorithm_slug>.c`
 *   and are imported via `?raw`.
 * - Every generated frame is validated, capped at MAX_EXECUTION_FRAMES = 5000, and deep-frozen.
 */

import { OperationType, SearchingCategoryTag } from '../../engine/types.js';
import {
  buildSearchResult,
  SearchResultType,
  validateSearchingInput,
} from '../../engine/searchingContract.js';
import { createSearchFrame } from './searchingAdapterHelpers.js';

export const SEARCHING_ADAPTER_TEMPLATE_SPEC = {
  id: 'template-searching-algorithm',
  name: 'Template Searching Algorithm',
  category: 'Searching',
  subCategory: 'Interval Search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description: 'Educational template demonstrating the unified Phase 02.1 searching adapter contract.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42], target: 21 },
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
  inputConstraints: {
    minSize: 0,
    uiMinSize: 0,
    maxSize: 50,
    requiresSorted: true,
    restrictionNote: 'Requires ascending sorted integer array up to 50 elements.',
  },
  validateInput(input) {
    return validateSearchingInput(input, this.inputConstraints);
  },
  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },
  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const target = Number(input?.target ?? 0);
    return [
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        explanation: `Initialized searching template for target ${target}.`,
        codeLine: 1,
        stats: {
          comparisons: 0,
          swaps: 0,
          reads: 0,
          writes: 0,
          custom: {
            targetComparisons: 0,
            probes: 0,
            iterations: 0,
            rangeReductions: 0,
            eliminatedElements: 0,
            candidateUpdates: 0,
            resultIndex: null,
          },
        },
        searchMeta: {
          low: 0,
          high: arr.length - 1,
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
      }),
    ];
  },
  complexity: {
    time: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Template asymptotic summary.',
  },
  code: {
    c: '// Canonical C99 source goes in implementations/c/<algorithm>.c',
    cpp: '',
    javascript: '',
    python: '',
    java: '',
  },
};
