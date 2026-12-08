/**
 * @file advancedSourceAdapter.js
 * Scoped brace-expanded source-loader adapter for all 25 Phase 06 Advanced Algorithms.
 */

import { ADVANCED_INDEX } from './advancedIndex.js';

const C_FILES = import.meta.glob(
  '/implementations/c/{fibonacci_recursion,tower_of_hanoi,recursive_subsets,n_queens,sudoku_solver,rat_in_a_maze,permutations,combination_sum,word_search,activity_selection,fractional_knapsack,job_sequencing,huffman_coding,jump_game,minimum_platforms,fibonacci_dp,zero_one_knapsack,longest_common_subsequence,longest_increasing_subsequence,edit_distance,coin_change_minimum,coin_change_count,matrix_chain_multiplication,rod_cutting,subset_sum}.c',
  { query: '?raw', import: 'default' }
);

const CPP_FILES = import.meta.glob(
  '/implementations/cpp/{fibonacci_recursion,tower_of_hanoi,recursive_subsets,n_queens,sudoku_solver,rat_in_a_maze,permutations,combination_sum,word_search,activity_selection,fractional_knapsack,job_sequencing,huffman_coding,jump_game,minimum_platforms,fibonacci_dp,zero_one_knapsack,longest_common_subsequence,longest_increasing_subsequence,edit_distance,coin_change_minimum,coin_change_count,matrix_chain_multiplication,rod_cutting,subset_sum}.cpp',
  { query: '?raw', import: 'default' }
);

const PY_FILES = import.meta.glob(
  '/implementations/python/{fibonacci_recursion,tower_of_hanoi,recursive_subsets,n_queens,sudoku_solver,rat_in_a_maze,permutations,combination_sum,word_search,activity_selection,fractional_knapsack,job_sequencing,huffman_coding,jump_game,minimum_platforms,fibonacci_dp,zero_one_knapsack,longest_common_subsequence,longest_increasing_subsequence,edit_distance,coin_change_minimum,coin_change_count,matrix_chain_multiplication,rod_cutting,subset_sum}.py',
  { query: '?raw', import: 'default' }
);

const JS_FILES = import.meta.glob(
  '/implementations/javascript/{fibonacci_recursion,tower_of_hanoi,recursive_subsets,n_queens,sudoku_solver,rat_in_a_maze,permutations,combination_sum,word_search,activity_selection,fractional_knapsack,job_sequencing,huffman_coding,jump_game,minimum_platforms,fibonacci_dp,zero_one_knapsack,longest_common_subsequence,longest_increasing_subsequence,edit_distance,coin_change_minimum,coin_change_count,matrix_chain_multiplication,rod_cutting,subset_sum}.js',
  { query: '?raw', import: 'default' }
);

const JAVA_FILES = import.meta.glob(
  '/implementations/java/{FibonacciRecursion,TowerOfHanoi,RecursiveSubsets,NQueens,SudokuSolver,RatInAMaze,Permutations,CombinationSum,WordSearch,ActivitySelection,FractionalKnapsack,JobSequencing,HuffmanCoding,JumpGame,MinimumPlatforms,FibonacciDp,ZeroOneKnapsack,LongestCommonSubsequence,LongestIncreasingSubsequence,EditDistance,CoinChangeMinimum,CoinChangeCount,MatrixChainMultiplication,RodCutting,SubsetSum}.java',
  { query: '?raw', import: 'default' }
);

export function createAdvancedAdapter(id) {
  const entry = ADVANCED_INDEX.find((item) => item.id === id);
  if (!entry) return null;

  return {
    ...entry,
    hasInteractiveStudio: true,
    workspaceRoute: `/workspace/advanced/${entry.id}`,
    async loadSources() {
      const [c, cpp, python, javascript, java] = await Promise.all([
        C_FILES[`/implementations/c/${entry.stem}.c`]?.() ?? '',
        CPP_FILES[`/implementations/cpp/${entry.stem}.cpp`]?.() ?? '',
        PY_FILES[`/implementations/python/${entry.stem}.py`]?.() ?? '',
        JS_FILES[`/implementations/javascript/${entry.stem}.js`]?.() ?? '',
        JAVA_FILES[`/implementations/java/${entry.javaClass}.java`]?.() ?? '',
      ]);
      return { c, cpp, python, javascript, java };
    },
  };
}

export async function loadAdvancedAdapter(id) {
  const base = createAdvancedAdapter(id);
  if (!base) return null;
  const code = await base.loadSources();
  return {
    ...base,
    code,
  };
}
