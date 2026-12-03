/**
 * @file TWO_POINTER_ADAPTER_TEMPLATE.js
 * Reference blueprint for authoring AlgoLens Two-Pointer adapters under src/algorithms/twoPointers/.
 * Do NOT import this file in production UI bundles; it serves solely as developer documentation.
 */

import { OperationType } from '../../engine/types.js';
import {
  TwoPointerResultType,
  buildTwoPointerResult,
  validateSingleTwoPointerInput,
} from '../../engine/twoPointerContract.js';
import { createTwoPointerFrame, makeCodeLines } from './twoPointerAdapterHelpers.js';

export const TEMPLATE_TWO_POINTER_ADAPTER = {
  id: 'example-two-pointer',
  name: 'Example Two-Pointer Algorithm',
  category: 'two-pointers',
  primaryCategory: 'Opposite-Direction',
  categoryTags: ['opposite-direction'],
  resultType: TwoPointerResultType.TARGET_PAIR,
  description: 'Concise pedagogical summary of the pointer invariant.',
  canonicalCPath: 'implementations/c/example.c',
  canonicalCNames: ['exampleFunction'],
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    twoPointerResult: true,
    isTwoPointer: true,
  },
  inputConstraints: {
    minSize: 0,
    maxSize: 50,
    requiresSorted: false,
    restrictionNote: 'Describe domain constraints transparently.',
  },
  defaultInput: {
    array: [1, 2, 3, 4, 5],
    target: 6,
  },
  presets: [],
  complexity: {
    best: 'O(n)',
    average: 'O(n)',
    worst: 'O(n)',
    space: 'O(1)',
    requiresSorted: false,
    inPlace: true,
    stable: false,
  },
  validateInput: (input) =>
    validateSingleTwoPointerInput({
      array: input?.array,
      target: input?.target,
      constraints: TEMPLATE_TWO_POINTER_ADAPTER.inputConstraints,
    }),
  generateFrames: (input) => {
    const arr = [...(input?.array || [])];
    const stats = {
      comparisons: 0,
      swaps: 0,
      reads: 0,
      writes: 0,
      custom: { pointerAdvances: 0 },
    };
    return [
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.COMPLETE,
        state: arr,
        pointers: [],
        explanation: 'Template execution frame.',
        codeLine: 1,
        codeLines: makeCodeLines(1, 1, 1, 1, 1),
        stats,
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.TARGET_PAIR,
          found: false,
        }),
      }),
    ];
  },
  code: {
    c: '// Canonical C99 implementation...',
    cpp: '// Modern C++17 implementation...',
    javascript: '// Clean ES6+ implementation...',
    python: '# Clean Python 3 implementation...',
    java: '// Clean Java implementation...',
  },
  educationalDetails: {
    definition: '',
    coreIntuition: '',
    inputRequirements: '',
    howItWorks: [],
    properties: [],
    complexity: { best: '', average: '', worst: '', space: '', explanation: '' },
    invariant: '',
    pseudocode: [],
    dryRunTable: [],
    advantages: [],
    limitations: [],
    commonMistakes: [],
    useCases: [],
    relatedAlgorithms: [],
  },
};
