/**
 * @file engineDemoAdapter.js
 * Phase 00 Engine Demonstration Adapter.
 * 
 * IMPORTANT: This is a deterministic engine demonstration adapter designed to verify
 * visualization canvas rendering, step transitions, comparison highlighting, and swap state.
 * It is NOT a complete sorting algorithm (such as Bubble Sort or Quick Sort), which will be
 * implemented by students during subsequent phases.
 */

import { OperationType } from '../../engine/types.js';

export const engineDemoAdapter = {
  id: 'array-engine-demo',
  name: 'Engine Demonstration: Array Operations',
  category: 'Fundamentals',
  subCategory: 'Arrays',
  dataStructureType: 'array',
  isDemonstration: true,
  description:
    'A deterministic demonstration verifying the AlgoLens visualization engine. Exhibits state initialization, element inspection, comparison highlighting, value swapping, and step completion across customizable array inputs.',

  defaultInput: [42, 17, 89, 5, 23, 64],

  /**
   * Validate and sanitize array input.
   * Supports array of numbers or comma-separated string.
   */
  validateInput(input) {
    let numbers = [];

    if (typeof input === 'string') {
      const parts = input.split(',').map((s) => s.trim()).filter(Boolean);
      numbers = parts.map(Number);
    } else if (Array.isArray(input)) {
      numbers = input.map(Number);
    } else {
      return { isValid: false, error: 'Input must be an array of numbers or comma-separated string.' };
    }

    if (numbers.length < 2) {
      return { isValid: false, error: 'Please provide at least 2 numbers to visualize operations.' };
    }

    if (numbers.length > 20) {
      return { isValid: false, error: 'Input size capped at 20 elements for optimal visual clarity.' };
    }

    for (let i = 0; i < numbers.length; i++) {
      if (Number.isNaN(numbers[i])) {
        return { isValid: false, error: `Invalid number detected at element position ${i + 1}.` };
      }
      if (numbers[i] < -999 || numbers[i] > 999) {
        return { isValid: false, error: 'Values must be between -999 and 999.' };
      }
    }

    return { isValid: true, sanitizedInput: numbers };
  },

  /**
   * Generate initial snapshot.
   */
  generateInitialState(input) {
    return [...input];
  },

  /**
   * Generate deterministic execution frames for this demonstration.
   * Performs inspection, comparison, swap on first pair, then inspection and swap on next pair.
   * @param {number[]} input
   * @returns {import('../../engine/types.js').ExecutionFrame[]}
   */
  generateFrames(input) {
    const arr = [...input];
    const frames = [];
    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;

    // Frame 0: Initialization
    frames.push({
      stepIndex: 0,
      operationType: OperationType.INIT,
      state: [...arr],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [],
      explanation: `Engine Initialized: Loaded array with ${arr.length} elements. Ready for step-by-step playback.`,
      codeLine: 1,
      stats: { comparisons, swaps, reads, writes },
      metadata: { phase: 'setup' },
    });

    // Frame 1: Inspect element 0
    reads += 1;
    frames.push({
      stepIndex: 1,
      operationType: OperationType.HIGHLIGHT,
      state: [...arr],
      activeIds: [0],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [],
      explanation: `Inspection: Element at index 0 has value ${arr[0]}.`,
      codeLine: 4,
      stats: { comparisons, swaps, reads, writes },
      metadata: { targetIndex: 0 },
    });

    // Frame 2: Compare elements at index 0 and 1
    comparisons += 1;
    reads += 2;
    const shouldSwapFirst = arr[0] > arr[1];
    frames.push({
      stepIndex: 2,
      operationType: OperationType.COMPARE,
      state: [...arr],
      activeIds: [],
      comparisonIds: [0, 1],
      modifiedIds: [],
      finalizedIds: [],
      explanation: `Comparison: Comparing index 0 (val: ${arr[0]}) with index 1 (val: ${arr[1]}). Condition (${arr[0]} > ${arr[1]}): ${shouldSwapFirst}.`,
      codeLine: 5,
      stats: { comparisons, swaps, reads, writes },
      metadata: { comparedIndices: [0, 1], conditionMet: shouldSwapFirst },
    });

    // Frame 3: Swap elements at 0 and 1
    if (shouldSwapFirst) {
      swaps += 1;
      writes += 2;
      const temp = arr[0];
      arr[0] = arr[1];
      arr[1] = temp;
      frames.push({
        stepIndex: 3,
        operationType: OperationType.SWAP,
        state: [...arr],
        activeIds: [],
        comparisonIds: [],
        modifiedIds: [0, 1],
        finalizedIds: [],
        explanation: `Swap Executed: Swapped elements at index 0 and 1. New order: [${arr[0]}, ${arr[1]}, ...].`,
        codeLine: 6,
        stats: { comparisons, swaps, reads, writes },
        metadata: { swappedIndices: [0, 1] },
      });
    } else {
      frames.push({
        stepIndex: 3,
        operationType: OperationType.READ,
        state: [...arr],
        activeIds: [0, 1],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [],
        explanation: `No Swap Required: Index 0 (${arr[0]}) is already <= index 1 (${arr[1]}).`,
        codeLine: 7,
        stats: { comparisons, swaps, reads, writes },
      });
    }

    // Frame 4 & 5: If there are at least 3 elements, demonstrate subsequent comparison
    if (arr.length >= 3) {
      comparisons += 1;
      reads += 2;
      const idxA = 1;
      const idxB = 2;
      const shouldSwapSecond = arr[idxA] > arr[idxB];

      frames.push({
        stepIndex: frames.length,
        operationType: OperationType.COMPARE,
        state: [...arr],
        activeIds: [],
        comparisonIds: [idxA, idxB],
        modifiedIds: [],
        finalizedIds: [],
        explanation: `Comparison: Evaluating index ${idxA} (${arr[idxA]}) and index ${idxB} (${arr[idxB]}). Condition: ${shouldSwapSecond}.`,
        codeLine: 5,
        stats: { comparisons, swaps, reads, writes },
      });

      if (shouldSwapSecond) {
        swaps += 1;
        writes += 2;
        const temp = arr[idxA];
        arr[idxA] = arr[idxB];
        arr[idxB] = temp;

        frames.push({
          stepIndex: frames.length,
          operationType: OperationType.SWAP,
          state: [...arr],
          activeIds: [],
          comparisonIds: [],
          modifiedIds: [idxA, idxB],
          finalizedIds: [],
          explanation: `Swap Executed: Swapped index ${idxA} and index ${idxB}. Current state updated.`,
          codeLine: 6,
          stats: { comparisons, swaps, reads, writes },
        });
      }
    }

    // Final Frame: Demonstration Finalized
    frames.push({
      stepIndex: frames.length,
      operationType: OperationType.COMPLETE,
      state: [...arr],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: arr.map((_, i) => i),
      explanation: `Demonstration Complete: Verified deterministic state generation, comparisons, swaps, and execution statistics.`,
      codeLine: 10,
      stats: { comparisons, swaps, reads, writes },
      metadata: { completed: true },
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(1)',
      worst: 'O(1)',
    },
    space: {
      auxiliary: 'O(1)',
    },
    explanation:
      'This demonstration performs a constant bounded sequence of sample operations (inspection, compare, swap) to verify the visual engine harness without executing a full algorithmic loop.',
  },

  code: {
    javascript: `// AlgoLens Engine Demonstration Harness (Phase 00)
// This code demonstrates the engine step mapping contract.
function demonstrateArrayOperations(arr) {
  // Step 1: Inspect element at index 0
  let first = arr[0];

  // Step 2: Compare adjacent elements
  if (arr[0] > arr[1]) {
    // Step 3: Swap elements if out of order
    let temp = arr[0];
    arr[0] = arr[1];
    arr[1] = temp;
  }

  // Final Step: Complete demonstration
  return arr;
}`,
    python: `# AlgoLens Engine Demonstration Harness (Phase 00)
def demonstrate_array_operations(arr):
    # Step 1: Inspect element at index 0
    first = arr[0]

    # Step 2: Compare adjacent elements
    if arr[0] > arr[1]:
        # Step 3: Swap elements if out of order
        arr[0], arr[1] = arr[1], arr[0]

    # Final Step: Complete demonstration
    return arr`,
    cpp: `// AlgoLens Engine Demonstration Harness (Phase 00)
#include <vector>
#include <utility>

void demonstrateArrayOperations(std::vector<int>& arr) {
    // Step 1: Inspect element at index 0
    int first = arr[0];

    // Step 2: Compare adjacent elements
    if (arr[0] > arr[1]) {
        // Step 3: Swap elements
        std::swap(arr[0], arr[1]);
    }

    // Final Step: Complete demonstration
}`,
    c: `// AlgoLens Engine Demonstration Harness (Phase 00)
#include <stdio.h>

void demonstrateArrayOperations(int arr[], int size) {
    if (size < 2) return;

    // Step 1: Inspect element at index 0
    int first = arr[0];

    // Step 2: Compare adjacent elements
    if (arr[0] > arr[1]) {
        // Step 3: Swap elements
        int temp = arr[0];
        arr[0] = arr[1];
        arr[1] = temp;
    }

    // Final Step: Complete demonstration
}`,
    java: `// AlgoLens Engine Demonstration Harness (Phase 00)
public class EngineDemonstration {
    public static void demonstrateArrayOperations(int[] arr) {
        if (arr.length < 2) return;

        // Step 1: Inspect element at index 0
        int first = arr[0];

        // Step 2: Compare adjacent elements
        if (arr[0] > arr[1]) {
            // Step 3: Swap elements
            int temp = arr[0];
            arr[0] = arr[1];
            arr[1] = temp;
        }

        // Final Step: Complete demonstration
    }
}`,
  },
};
