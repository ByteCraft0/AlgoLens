import { describe, expect, it } from 'vitest';
import { AdvancedAlgorithmId } from '../algorithms/advanced/contracts.js';
import { runAdvancedAlgorithm } from '../algorithms/advanced/operations.js';
import {
  isSubsequence,
  validateHanoiMoves,
  validateMazePath,
  validateNQueensBoard,
  validateSudokuBoard,
  validateWordSearchPath,
} from '../algorithms/advanced/invariants.js';

describe('Phase 06 Recursion & Backtracking Engines (9 Algorithms)', () => {
  it('Fibonacci Recursion matches iterative reference and enforces bounds', () => {
    const res = runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_RECURSION, { n: 7 });
    expect(res.valid).toBe(true);
    expect(res.summary.result).toBe(13);
    expect(res.summary.repeatedSubproblems).toBeGreaterThan(0);

    const zero = runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_RECURSION, { n: 0 });
    expect(zero.summary.result).toBe(0);

    const bad = runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_RECURSION, { n: 15 });
    expect(bad.valid).toBe(false);
  });

  it('Tower of Hanoi produces 2^n - 1 legal moves', () => {
    const res = runAdvancedAlgorithm(AdvancedAlgorithmId.TOWER_OF_HANOI, { disks: 4 });
    expect(res.valid).toBe(true);
    expect(res.summary.moveCount).toBe(15);
    expect(validateHanoiMoves(4, res.summary.moves).valid).toBe(true);
  });

  it('Recursive Subsets generates 2^n subsets including empty input', () => {
    const empty = runAdvancedAlgorithm(AdvancedAlgorithmId.RECURSIVE_SUBSETS, { items: [] });
    expect(empty.summary.subsets).toEqual([[]]);

    const res = runAdvancedAlgorithm(AdvancedAlgorithmId.RECURSIVE_SUBSETS, { items: [1, 2, 3] });
    expect(res.summary.count).toBe(8);
  });

  it('N-Queens finds valid boards and handles unsatisfiable n=2,3', () => {
    const n4 = runAdvancedAlgorithm(AdvancedAlgorithmId.N_QUEENS, { n: 4, findAll: true });
    expect(n4.summary.solutionCount).toBe(2);
    expect(n4.summary.solutions.every((s) => validateNQueensBoard(4, s))).toBe(true);

    const n3 = runAdvancedAlgorithm(AdvancedAlgorithmId.N_QUEENS, { n: 3, findAll: false });
    expect(n3.summary.solutionCount).toBe(0);
  });

  it('Sudoku Solver preserves clues and solves valid 9x9 grid, rejecting contradictory clues', () => {
    const res = runAdvancedAlgorithm(AdvancedAlgorithmId.SUDOKU_SOLVER);
    expect(res.valid).toBe(true);
    expect(res.summary.solved).toBe(true);
    expect(res.summary.invariantValid).toBe(true);

    const badBoard = Array.from({ length: 9 }, () => Array(9).fill(0));
    badBoard[0][0] = 5;
    badBoard[0][1] = 5;
    const bad = runAdvancedAlgorithm(AdvancedAlgorithmId.SUDOKU_SOLVER, { board: badBoard });
    expect(bad.valid).toBe(false);
    expect(validateSudokuBoard(res.summary.board)).toBe(true);
  });

  it('Rat in a Maze, Permutations, Combination Sum, and Word Search satisfy invariants', () => {
    const mazeRes = runAdvancedAlgorithm(AdvancedAlgorithmId.RAT_IN_A_MAZE);
    expect(mazeRes.summary.found).toBe(true);
    expect(validateMazePath([
      [1, 0, 0, 0],
      [1, 1, 0, 1],
      [0, 1, 0, 0],
      [1, 1, 1, 1],
    ], mazeRes.summary.path)).toBe(true);

    const blockedMaze = runAdvancedAlgorithm(AdvancedAlgorithmId.RAT_IN_A_MAZE, { maze: [[0, 1], [1, 1]] });
    expect(blockedMaze.summary.found).toBe(false);

    const perms = runAdvancedAlgorithm(AdvancedAlgorithmId.PERMUTATIONS, { items: [1, 1, 2] });
    expect(perms.summary.count).toBe(3);

    const comb = runAdvancedAlgorithm(AdvancedAlgorithmId.COMBINATION_SUM, { candidates: [2, 3, 6, 7], target: 7 });
    expect(comb.summary.combinations).toEqual([[2, 2, 3], [7]]);

    const ws = runAdvancedAlgorithm(AdvancedAlgorithmId.WORD_SEARCH);
    expect(ws.summary.found).toBe(true);
    expect(validateWordSearchPath([
      ['A', 'B', 'C', 'E'],
      ['S', 'F', 'C', 'S'],
      ['A', 'D', 'E', 'E'],
    ], 'ABCCED', ws.summary.path)).toBe(true);
  });
});

describe('Phase 06 Greedy & Dynamic Programming Engines (16 Algorithms)', () => {
  it('Greedy: Activity Selection, Fractional Knapsack, Job Sequencing, Huffman, Jump Game, Minimum Platforms', () => {
    const act = runAdvancedAlgorithm(AdvancedAlgorithmId.ACTIVITY_SELECTION);
    expect(act.summary.count).toBe(3);

    const fk = runAdvancedAlgorithm(AdvancedAlgorithmId.FRACTIONAL_KNAPSACK);
    expect(fk.summary.totalValue).toBeCloseTo(52, 5);

    const js = runAdvancedAlgorithm(AdvancedAlgorithmId.JOB_SEQUENCING);
    expect(js.summary.totalProfit).toBe(142);

    const huff = runAdvancedAlgorithm(AdvancedAlgorithmId.HUFFMAN_CODING);
    expect(huff.summary.weightedPathLength).toBe(224);
    const codes = Object.values(huff.summary.codes);
    for (let i = 0; i < codes.length; i++) {
      for (let j = 0; j < codes.length; j++) {
        if (i !== j) expect(codes[j].startsWith(codes[i])).toBe(false);
      }
    }

    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.JUMP_GAME, { nums: [2, 3, 1, 1, 4] }).summary.reachable).toBe(true);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.JUMP_GAME, { nums: [3, 2, 1, 0, 4] }).summary.reachable).toBe(false);

    const plat = runAdvancedAlgorithm(AdvancedAlgorithmId.MINIMUM_PLATFORMS);
    expect(plat.summary.maxPlatforms).toBe(3);
  });

  it('DP: Fibonacci Memo/Tab, 0/1 Knapsack, LCS, LIS, Edit Distance', () => {
    const memo = runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_DP, { n: 10, strategy: 'memoization' });
    const tab = runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_DP, { n: 10, strategy: 'tabulation' });
    expect(memo.summary.result).toBe(55);
    expect(tab.summary.result).toBe(55);
    expect(memo.summary.cacheHits).toBeGreaterThan(0);

    const kp = runAdvancedAlgorithm(AdvancedAlgorithmId.ZERO_ONE_KNAPSACK);
    expect(kp.summary.maxValue).toBe(9);
    expect(kp.summary.totalWeight).toBeLessThanOrEqual(7);

    const lcs = runAdvancedAlgorithm(AdvancedAlgorithmId.LCS);
    expect(lcs.summary.length).toBe(4);
    expect(isSubsequence(lcs.summary.subsequence, 'ABCBDAB')).toBe(true);
    expect(isSubsequence(lcs.summary.subsequence, 'BDCABA')).toBe(true);

    const lis = runAdvancedAlgorithm(AdvancedAlgorithmId.LIS);
    expect(lis.summary.length).toBe(4);
    for (let i = 1; i < lis.summary.subsequence.length; i++) {
      expect(lis.summary.subsequence[i]).toBeGreaterThan(lis.summary.subsequence[i - 1]);
    }

    const ed = runAdvancedAlgorithm(AdvancedAlgorithmId.EDIT_DISTANCE);
    expect(ed.summary.distance).toBe(3);
  });

  it('DP: Coin Change Min/Count, Matrix Chain, Rod Cutting, Subset Sum', () => {
    const ccMin = runAdvancedAlgorithm(AdvancedAlgorithmId.COIN_CHANGE_MIN, { coins: [1, 2, 5], amount: 11 });
    expect(ccMin.summary.minCoins).toBe(3);
    expect(ccMin.summary.selectedCoins.reduce((a, b) => a + b, 0)).toBe(11);

    const ccUnreach = runAdvancedAlgorithm(AdvancedAlgorithmId.COIN_CHANGE_MIN, { coins: [2], amount: 3 });
    expect(ccUnreach.summary.reachable).toBe(false);
    expect(ccUnreach.summary.minCoins).toBe(-1);

    const ccWays = runAdvancedAlgorithm(AdvancedAlgorithmId.COIN_CHANGE_COUNT, { coins: [1, 2, 5], amount: 5 });
    expect(ccWays.summary.ways).toBe(4);

    const mcm = runAdvancedAlgorithm(AdvancedAlgorithmId.MATRIX_CHAIN, { dims: [10, 30, 5, 60] });
    expect(mcm.summary.minCost).toBe(4500);

    const rod = runAdvancedAlgorithm(AdvancedAlgorithmId.ROD_CUTTING, { length: 4, prices: [1, 5, 8, 9] });
    expect(rod.summary.maxRevenue).toBe(10);
    expect(rod.summary.cuts.reduce((a, b) => a + b, 0)).toBe(4);

    const ssOk = runAdvancedAlgorithm(AdvancedAlgorithmId.SUBSET_SUM, { items: [3, 34, 4, 12, 5, 2], target: 9 });
    expect(ssOk.summary.possible).toBe(true);
    expect(ssOk.summary.subset.reduce((a, b) => a + b, 0)).toBe(9);

    const ssNo = runAdvancedAlgorithm(AdvancedAlgorithmId.SUBSET_SUM, { items: [3, 34, 4, 12, 5, 2], target: 30 });
    expect(ssNo.summary.possible).toBe(false);
  });

  it('covers error bounds, invariant failure branches, and zero/duplicate edge cases', () => {
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.FIB_RECURSION, { n: -1 }).error).toBeTruthy();
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.TOWER_OF_HANOI, { disks: 0 }).error).toBeTruthy();
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.MATRIX_CHAIN, { dims: [10] }).error).toBeTruthy();

    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.N_QUEENS, { n: 2 }).summary.solutionCount).toBe(0);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.N_QUEENS, { n: 3 }).summary.solutionCount).toBe(0);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.RAT_IN_A_MAZE, { maze: [[0, 1], [1, 1]] }).summary.found).toBe(false);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.HUFFMAN_CODING, { freqs: { A: 42 } }).summary.weightedPathLength).toBe(0);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.FRACTIONAL_KNAPSACK, { capacity: 0, items: [{ id: 'A', weight: 2, value: 10 }] }).summary.totalValue).toBe(0);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.SUBSET_SUM, { items: [0, 0, 5, 5], target: 10 }).summary.possible).toBe(true);
    expect(runAdvancedAlgorithm(AdvancedAlgorithmId.COIN_CHANGE_COUNT, { coins: [2], amount: 3 }).summary.ways).toBe(0);

    expect(validateNQueensBoard([0, 0, 1, 2])).toBe(false);
    expect(validateSudokuBoard(Array.from({ length: 9 }, () => Array(9).fill(0)))).toBe(false);
    expect(validateHanoiMoves(2, [{ from: 'A', to: 'C', disk: 2 }]).valid).toBe(false);
    expect(validateWordSearchPath([['A']], 'A', [[0, 0]])).toBe(true);
    expect(validateWordSearchPath([['A']], 'B', [[0, 0]])).toBe(false);
  });
});
