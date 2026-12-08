/**
 * @file operations.js
 * Unified Phase 06 Advanced Algorithms Dispatcher.
 */

import { AdvancedAlgorithmId, DEFAULT_ADVANCED_INPUTS } from './contracts.js';
import { runFibonacciRecursion, runTowerOfHanoi, runRecursiveSubsets } from './recursionOps.js';
import {
  runNQueens,
  runSudokuSolver,
  runRatInAMaze,
  runPermutations,
  runCombinationSum,
  runWordSearch,
} from './backtrackingOps.js';
import {
  runActivitySelection,
  runFractionalKnapsack,
  runJobSequencing,
  runHuffmanCoding,
  runJumpGame,
  runMinimumPlatforms,
} from './greedyOps.js';
import {
  runFibonacciDp,
  runZeroOneKnapsack,
  runLcs,
  runLis,
  runEditDistance,
  runCoinChangeMin,
  runCoinChangeCount,
  runMatrixChainMultiplication,
  runRodCutting,
  runSubsetSum,
} from './dynamicProgrammingOps.js';

export function runAdvancedAlgorithm(algorithmId, customInput = null) {
  const input = customInput || DEFAULT_ADVANCED_INPUTS[algorithmId] || {};

  switch (algorithmId) {
    case AdvancedAlgorithmId.FIB_RECURSION:
      return runFibonacciRecursion(input);
    case AdvancedAlgorithmId.TOWER_OF_HANOI:
      return runTowerOfHanoi(input);
    case AdvancedAlgorithmId.RECURSIVE_SUBSETS:
      return runRecursiveSubsets(input);
    case AdvancedAlgorithmId.N_QUEENS:
      return runNQueens(input);
    case AdvancedAlgorithmId.SUDOKU_SOLVER:
      return runSudokuSolver(input);
    case AdvancedAlgorithmId.RAT_IN_A_MAZE:
      return runRatInAMaze(input);
    case AdvancedAlgorithmId.PERMUTATIONS:
      return runPermutations(input);
    case AdvancedAlgorithmId.COMBINATION_SUM:
      return runCombinationSum(input);
    case AdvancedAlgorithmId.WORD_SEARCH:
      return runWordSearch(input);
    case AdvancedAlgorithmId.ACTIVITY_SELECTION:
      return runActivitySelection(input);
    case AdvancedAlgorithmId.FRACTIONAL_KNAPSACK:
      return runFractionalKnapsack(input);
    case AdvancedAlgorithmId.JOB_SEQUENCING:
      return runJobSequencing(input);
    case AdvancedAlgorithmId.HUFFMAN_CODING:
      return runHuffmanCoding(input);
    case AdvancedAlgorithmId.JUMP_GAME:
      return runJumpGame(input);
    case AdvancedAlgorithmId.MINIMUM_PLATFORMS:
      return runMinimumPlatforms(input);
    case AdvancedAlgorithmId.FIB_DP:
      return runFibonacciDp(input);
    case AdvancedAlgorithmId.ZERO_ONE_KNAPSACK:
      return runZeroOneKnapsack(input);
    case AdvancedAlgorithmId.LCS:
      return runLcs(input);
    case AdvancedAlgorithmId.LIS:
      return runLis(input);
    case AdvancedAlgorithmId.EDIT_DISTANCE:
      return runEditDistance(input);
    case AdvancedAlgorithmId.COIN_CHANGE_MIN:
      return runCoinChangeMin(input);
    case AdvancedAlgorithmId.COIN_CHANGE_COUNT:
      return runCoinChangeCount(input);
    case AdvancedAlgorithmId.MATRIX_CHAIN:
      return runMatrixChainMultiplication(input);
    case AdvancedAlgorithmId.ROD_CUTTING:
      return runRodCutting(input);
    case AdvancedAlgorithmId.SUBSET_SUM:
      return runSubsetSum(input);
    default:
      return {
        valid: false,
        error: `Unknown advanced algorithm: ${algorithmId}`,
        frames: [],
        summary: null,
      };
  }
}
