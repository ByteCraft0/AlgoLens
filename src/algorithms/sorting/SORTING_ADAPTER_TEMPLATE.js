/**
 * @file SORTING_ADAPTER_TEMPLATE.js
 * Blueprint for integrating future human-authored sorting implementations into AlgoLens.
 *
 * IMPORTANT:
 * - Do NOT register this template as a live algorithm in ADAPTER_REGISTRY.
 * - Canonical C implementations must live in `implementations/c/<algorithm_slug>.c`
 *   authored independently and imported via `?raw`.
 * - Every generated frame is validated, capped at MAX_EXECUTION_FRAMES = 5000, and deep-frozen.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { validateSortingInput } from '../../engine/sortingContract.js';

export const SORTING_ADAPTER_TEMPLATE_SPEC = {
  id: 'template-sorting-algorithm',
  name: 'Template Sorting Algorithm',
  category: 'sorting',
  categoryTags: [SortingCategoryTag.COMPARISON_BASED, SortingCategoryTag.IN_PLACE],
  dataStructureType: 'array',
  description: 'Educational template demonstrating the unified Phase 01.F sorting adapter contract.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  /**
   * Modular UI & Visualizer capability flags.
   * Enable ONLY the panels semantically required by this algorithm.
   */
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    treeHeap: false,
    auxiliaryArrays: false,
    buckets: false,
    sortingNetwork: false,
    recursionTree: false,
    callStack: false,
    partitionInfo: false,
    comparisonLab: false,
  },

  /**
   * Declarative input bounds enforced by validateInput and InputConfigPanel.
   */
  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: 'Supports integers within [-999, 999] up to 50 elements.',
  },

  validateInput(input) {
    return validateSortingInput(input, this.inputConstraints);
  },

  generateInitialState(input) {
    return Array.isArray(input) ? [...input] : [];
  },

  /**
   * Deterministic frame generator template.
   * Populate optional metadata keys (`array`, `treeHeap`, `auxiliary`, `buckets`, `sortingNetwork`, `recursion`)
   * matching declared capabilities.
   */
  generateFrames(input, options = {}) {
    const arr = Array.isArray(input) ? [...input] : [];
    const order = options?.order === 'desc' ? 'desc' : 'asc';
    const elementTags = buildDuplicateTags(arr);

    return [
      {
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: [...arr],
        activeIds: [],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [],
        candidateIds: [],
        explanation: `Template initial state (${order} order).`,
        codeLine: 1,
        stats: {
          comparisons: 0,
          swaps: 0,
          reads: 0,
          writes: 0,
          custom: {},
        },
        metadata: {
          order,
          elementTags,
          array: {
            displayMode: 'bars',
          },
        },
      },
    ];
  },

  complexity: {
    time: { best: 'O(?)', average: 'O(?)', worst: 'O(?)' },
    space: { auxiliary: 'O(?)' },
    explanation: 'Document invariant-driven best, average, worst, and auxiliary space bounds.',
  },

  educational: {
    coreConcept: 'Explain the key mechanism cleanly.',
    invariant: 'State the exact loop/recursive invariant.',
    stability: {
      isStable: false,
      explanation: 'Verify stability using tracked element identities.',
    },
  },

  code: {
    // Load canonical C reference with: import cSourceRaw from '../../../implementations/c/<file>.c?raw';
    c: '// Canonical human-authored C source goes in implementations/c/<algorithm>.c',
    cpp: '',
    javascript: '',
    python: '',
    java: '',
  },
};
