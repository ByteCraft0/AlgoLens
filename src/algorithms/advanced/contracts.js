/**
 * @file contracts.js
 * Shared Phase 06 Advanced Algorithms Contracts, Limits, Modes, and Compatible Input Groups.
 */

export const ADVANCED_LIMITS = Object.freeze({
  MAX_FRAMES: 500,
  MAX_ENUM_RESULTS: 120,
  MAX_FIB_RECURSIVE: 10,
  MAX_FIB_DP: 40,
  MAX_HANOI_DISKS: 6,
  MAX_SUBSET_ITEMS: 8,
  MAX_PERMUTATION_ITEMS: 6,
  MAX_QUEENS: 8,
  MAX_GRID_DIM: 10,
  MAX_STRING_LEN: 20,
  MAX_DP_CAPACITY: 60,
  MAX_MATRIX_CHAIN: 10,
  INT32_MAX: 2147483647,
});

export const AdvancedAlgorithmId = Object.freeze({
  // Recursion (3)
  FIB_RECURSION: 'fibonacci-recursion',
  TOWER_OF_HANOI: 'tower-of-hanoi',
  RECURSIVE_SUBSETS: 'recursive-subsets',
  // Backtracking (6)
  N_QUEENS: 'n-queens',
  SUDOKU_SOLVER: 'sudoku-solver',
  RAT_IN_A_MAZE: 'rat-in-a-maze',
  PERMUTATIONS: 'permutations',
  COMBINATION_SUM: 'combination-sum',
  WORD_SEARCH: 'word-search',
  // Greedy (6)
  ACTIVITY_SELECTION: 'activity-selection',
  FRACTIONAL_KNAPSACK: 'fractional-knapsack',
  JOB_SEQUENCING: 'job-sequencing',
  HUFFMAN_CODING: 'huffman-coding',
  JUMP_GAME: 'jump-game',
  MINIMUM_PLATFORMS: 'minimum-platforms',
  // Dynamic Programming (10)
  FIB_DP: 'fibonacci-dp',
  ZERO_ONE_KNAPSACK: 'zero-one-knapsack',
  LCS: 'longest-common-subsequence',
  LIS: 'longest-increasing-subsequence',
  EDIT_DISTANCE: 'edit-distance',
  COIN_CHANGE_MIN: 'coin-change-minimum',
  COIN_CHANGE_COUNT: 'coin-change-count',
  MATRIX_CHAIN: 'matrix-chain-multiplication',
  ROD_CUTTING: 'rod-cutting',
  SUBSET_SUM: 'subset-sum',
});

export const COMPATIBLE_INPUT_GROUPS = Object.freeze({
  [AdvancedAlgorithmId.FIB_RECURSION]: 'fibonacci',
  [AdvancedAlgorithmId.FIB_DP]: 'fibonacci',
  [AdvancedAlgorithmId.LCS]: 'two-strings',
  [AdvancedAlgorithmId.EDIT_DISTANCE]: 'two-strings',
  [AdvancedAlgorithmId.FRACTIONAL_KNAPSACK]: 'knapsack',
  [AdvancedAlgorithmId.ZERO_ONE_KNAPSACK]: 'knapsack',
  [AdvancedAlgorithmId.COIN_CHANGE_MIN]: 'coin-change',
  [AdvancedAlgorithmId.COIN_CHANGE_COUNT]: 'coin-change',
  [AdvancedAlgorithmId.RECURSIVE_SUBSETS]: 'subset-items',
  [AdvancedAlgorithmId.SUBSET_SUM]: 'subset-items',
});

export const DEFAULT_ADVANCED_INPUTS = Object.freeze({
  [AdvancedAlgorithmId.FIB_RECURSION]: { n: 5 },
  [AdvancedAlgorithmId.TOWER_OF_HANOI]: { disks: 3 },
  [AdvancedAlgorithmId.RECURSIVE_SUBSETS]: { items: [1, 2, 3], target: 4 },
  [AdvancedAlgorithmId.N_QUEENS]: { n: 4, findAll: false },
  [AdvancedAlgorithmId.SUDOKU_SOLVER]: {
    board: [
      [5, 3, 0, 0, 7, 0, 0, 0, 0],
      [6, 0, 0, 1, 9, 5, 0, 0, 0],
      [0, 9, 8, 0, 0, 0, 0, 6, 0],
      [8, 0, 0, 0, 6, 0, 0, 0, 3],
      [4, 0, 0, 8, 0, 3, 0, 0, 1],
      [7, 0, 0, 0, 2, 0, 0, 0, 6],
      [0, 6, 0, 0, 0, 0, 2, 8, 0],
      [0, 0, 0, 4, 1, 9, 0, 0, 5],
      [0, 0, 0, 0, 8, 0, 0, 7, 9],
    ],
  },
  [AdvancedAlgorithmId.RAT_IN_A_MAZE]: {
    maze: [
      [1, 0, 0, 0],
      [1, 1, 0, 1],
      [0, 1, 0, 0],
      [1, 1, 1, 1],
    ],
  },
  [AdvancedAlgorithmId.PERMUTATIONS]: { items: [1, 2, 3] },
  [AdvancedAlgorithmId.COMBINATION_SUM]: { candidates: [2, 3, 6, 7], target: 7 },
  [AdvancedAlgorithmId.WORD_SEARCH]: {
    grid: [
      ['A', 'B', 'C', 'E'],
      ['S', 'F', 'C', 'S'],
      ['A', 'D', 'E', 'E'],
    ],
    word: 'ABCCED',
  },
  [AdvancedAlgorithmId.ACTIVITY_SELECTION]: {
    activities: [
      { id: 'A1', start: 1, finish: 4 },
      { id: 'A2', start: 3, finish: 5 },
      { id: 'A3', start: 0, finish: 6 },
      { id: 'A4', start: 5, finish: 7 },
      { id: 'A5', start: 3, finish: 9 },
      { id: 'A6', start: 5, finish: 9 },
      { id: 'A7', start: 6, finish: 10 },
      { id: 'A8', start: 8, finish: 11 },
    ],
  },
  [AdvancedAlgorithmId.FRACTIONAL_KNAPSACK]: {
    capacity: 10,
    items: [
      { id: 'I1', weight: 2, value: 12 },
      { id: 'I2', weight: 3, value: 15 },
      { id: 'I3', weight: 5, value: 25 },
      { id: 'I4', weight: 4, value: 16 },
    ],
  },
  [AdvancedAlgorithmId.JOB_SEQUENCING]: {
    jobs: [
      { id: 'J1', deadline: 2, profit: 100 },
      { id: 'J2', deadline: 1, profit: 19 },
      { id: 'J3', deadline: 2, profit: 27 },
      { id: 'J4', deadline: 1, profit: 25 },
      { id: 'J5', deadline: 3, profit: 15 },
    ],
  },
  [AdvancedAlgorithmId.HUFFMAN_CODING]: {
    frequencies: [
      { symbol: 'a', freq: 5 },
      { symbol: 'b', freq: 9 },
      { symbol: 'c', freq: 12 },
      { symbol: 'd', freq: 13 },
      { symbol: 'e', freq: 16 },
      { symbol: 'f', freq: 45 },
    ],
  },
  [AdvancedAlgorithmId.JUMP_GAME]: { nums: [2, 3, 1, 1, 4] },
  [AdvancedAlgorithmId.MINIMUM_PLATFORMS]: {
    arrivals: [900, 940, 950, 1100, 1500, 1800],
    departures: [910, 1200, 1120, 1130, 1900, 2000],
  },
  [AdvancedAlgorithmId.FIB_DP]: { n: 6, strategy: 'tabulation' },
  [AdvancedAlgorithmId.ZERO_ONE_KNAPSACK]: {
    capacity: 7,
    items: [
      { id: 'I1', weight: 1, value: 1 },
      { id: 'I2', weight: 3, value: 4 },
      { id: 'I3', weight: 4, value: 5 },
      { id: 'I4', weight: 5, value: 7 },
    ],
  },
  [AdvancedAlgorithmId.LCS]: { strA: 'ABCBDAB', strB: 'BDCABA' },
  [AdvancedAlgorithmId.LIS]: { nums: [10, 9, 2, 5, 3, 7, 101, 18] },
  [AdvancedAlgorithmId.EDIT_DISTANCE]: { strA: 'HORSE', strB: 'ROS' },
  [AdvancedAlgorithmId.COIN_CHANGE_MIN]: { coins: [1, 2, 5], amount: 11 },
  [AdvancedAlgorithmId.COIN_CHANGE_COUNT]: { coins: [1, 2, 5], amount: 5 },
  [AdvancedAlgorithmId.MATRIX_CHAIN]: { dims: [10, 30, 5, 60] },
  [AdvancedAlgorithmId.ROD_CUTTING]: { length: 4, prices: [1, 5, 8, 9] },
  [AdvancedAlgorithmId.SUBSET_SUM]: { items: [3, 34, 4, 12, 5, 2], target: 9 },
});

export function getCompatibilityNotice(prevId, nextId) {
  if (!prevId || prevId === nextId) return null;
  if (
    (prevId === AdvancedAlgorithmId.FRACTIONAL_KNAPSACK && nextId === AdvancedAlgorithmId.ZERO_ONE_KNAPSACK) ||
    (prevId === AdvancedAlgorithmId.ZERO_ONE_KNAPSACK && nextId === AdvancedAlgorithmId.FRACTIONAL_KNAPSACK)
  ) {
    return 'Preserved items and capacity. Note: Fractional Knapsack allows splitting items, whereas 0/1 Knapsack requires whole items.';
  }
  if (
    (prevId === AdvancedAlgorithmId.COIN_CHANGE_MIN && nextId === AdvancedAlgorithmId.COIN_CHANGE_COUNT) ||
    (prevId === AdvancedAlgorithmId.COIN_CHANGE_COUNT && nextId === AdvancedAlgorithmId.COIN_CHANGE_MIN)
  ) {
    return 'Preserved coin denominations and target amount. Objective switched between minimum coin count and combination count.';
  }
  if (
    (prevId === AdvancedAlgorithmId.LCS && nextId === AdvancedAlgorithmId.EDIT_DISTANCE) ||
    (prevId === AdvancedAlgorithmId.EDIT_DISTANCE && nextId === AdvancedAlgorithmId.LCS)
  ) {
    return 'Preserved both input strings. Objective switched between longest common subsequence and minimum Levenshtein edit distance.';
  }
  return null;
}
