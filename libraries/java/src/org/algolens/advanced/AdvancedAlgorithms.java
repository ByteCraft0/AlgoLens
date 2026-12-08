package org.algolens.advanced;

import java.util.List;
import org.algolens.internal.advanced.*;

public final class AdvancedAlgorithms {
    private AdvancedAlgorithms() {}

    public static long fibonacciRecursion(int n) {
        return FibonacciRecursion.fib(n);
    }

    public static List<String> towerOfHanoi(int disks) {
        return TowerOfHanoi.solveHanoi(disks);
    }

    public static List<List<Integer>> recursiveSubsets(int[] items) {
        return RecursiveSubsets.subsets(items);
    }

    public static List<int[]> nQueens(int n) {
        return NQueens.solve(n);
    }

    public static boolean sudokuSolver(int[][] board) {
        return SudokuSolver.solve(board);
    }

    public static List<int[]> ratInAMaze(int[][] maze) {
        return RatInAMaze.solve(maze);
    }

    public static List<List<Integer>> permutations(int[] items) {
        return Permutations.uniquePermutations(items);
    }

    public static List<List<Integer>> combinationSum(int[] candidates, int target) {
        return CombinationSum.solve(candidates, target);
    }

    public static boolean wordSearch(char[][] grid, String word) {
        return WordSearch.exists(grid, word);
    }

    public static int activitySelection(int[][] activities) {
        return ActivitySelection.maxActivities(activities);
    }

    public static double fractionalKnapsack(int capacity, int[][] items) {
        return FractionalKnapsack.maxValue(capacity, items);
    }

    public static int jobSequencing(int[][] jobs) {
        return JobSequencing.maxProfit(jobs);
    }

    public static long huffmanCoding(int[] freqs) {
        return HuffmanCoding.weightedPathLength(freqs);
    }

    public static boolean jumpGame(int[] nums) {
        return JumpGame.canReachEnd(nums);
    }

    public static int minimumPlatforms(int[] arrivals, int[] departures) {
        return MinimumPlatforms.minPlatforms(arrivals, departures);
    }

    public static long fibonacciDp(int n) {
        return FibonacciDp.fib(n);
    }

    public static int zeroOneKnapsack(int capacity, int[] weights, int[] values) {
        return ZeroOneKnapsack.maxValue(capacity, weights, values);
    }

    public static int longestCommonSubsequence(String a, String b) {
        return LongestCommonSubsequence.lcsLength(a, b);
    }

    public static int longestIncreasingSubsequence(int[] nums) {
        return LongestIncreasingSubsequence.lisLength(nums);
    }

    public static int editDistance(String a, String b) {
        return EditDistance.minDistance(a, b);
    }

    public static int coinChangeMinimum(int[] coins, int amount) {
        return CoinChangeMinimum.minCoins(coins, amount);
    }

    public static long coinChangeCount(int[] coins, int amount) {
        return CoinChangeCount.countWays(coins, amount);
    }

    public static long matrixChainMultiplication(int[] dims) {
        return MatrixChainMultiplication.minCost(dims);
    }

    public static int rodCutting(int length, int[] prices) {
        return RodCutting.maxRevenue(length, prices);
    }

    public static boolean subsetSum(int[] items, int target) {
        return SubsetSum.canPartitionSum(items, target);
    }
}
