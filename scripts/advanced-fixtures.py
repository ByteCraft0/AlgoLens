#!/usr/bin/env python3
"""
Deterministic Phase 06 Advanced Algorithms Fixtures Generator (C99, C++17, Python 3, JS ESM, Java 17).
Covers 125 meaningful scenarios per language across all 25 Recursion, Backtracking, Greedy, and DP entries.
Supports both --educational (implementations/*) and standalone library modes (libraries/*).
"""

import sys
import os


def c_code(educational=False):
    if educational:
        return r"""
#include <assert.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

int64_t fibonacci_recursion(int n);
int tower_of_hanoi(int disks, int *out_from, int *out_to);
int recursive_subsets_count(const int *arr, int n);
int solve_n_queens(int n, int *out_first_solution);
int solve_sudoku(int board[81]);
int rat_in_a_maze(const int *maze, int rows, int cols, int *out_path_len);
int count_unique_permutations(const int *arr, int n);
int combination_sum_count(const int *cands, int n, int target);
int word_search(const char *grid, int rows, int cols, const char *word);
int activity_selection(const int *starts, const int *finishes, int n);
double fractional_knapsack(int capacity, const int *weights, const int *values, int n);
int job_sequencing(const int *deadlines, const int *profits, int n, int *out_count);
int64_t huffman_weighted_path_length(const int *freqs, int n);
int jump_game_can_reach(const int *nums, int n);
int minimum_platforms(const int *arrivals, const int *departures, int n);
int64_t fibonacci_dp(int n);
int zero_one_knapsack(int capacity, const int *weights, const int *values, int n);
int longest_common_subsequence(const char *a, const char *b);
int longest_increasing_subsequence(const int *nums, int n);
int edit_distance(const char *a, const char *b);
int coin_change_minimum(const int *coins, int k, int amount);
int64_t coin_change_count_ways(const int *coins, int k, int amount);
int64_t matrix_chain_multiplication(const int *dims, int dims_len);
int rod_cutting(int length, const int *prices, int prices_len);
int subset_sum(const int *items, int n, int target);

static int verify_hanoi_moves(int disks, const int *u, const int *v, int count) {
    int pegs[3][16], top[3] = {0, 0, 0};
    for (int d = disks; d >= 1; --d) pegs[0][top[0]++] = d;
    for (int i = 0; i < count; ++i) {
        int a = u[i] - 'A', b = v[i] - 'A';
        if (a < 0 || a > 2 || b < 0 || b > 2 || a == b || top[a] == 0) return 0;
        int disk = pegs[a][--top[a]];
        if (top[b] > 0 && pegs[b][top[b] - 1] < disk) return 0;
        pegs[b][top[b]++] = disk;
    }
    if (top[0] != 0 || top[1] != 0 || top[2] != disks) return 0;
    for (int i = 0; i < disks; ++i) if (pegs[2][i] != disks - i) return 0;
    return 1;
}

static int verify_sudoku_valid(const int b[81], const int clues[81]) {
    for (int i = 0; i < 81; ++i) {
        if (b[i] < 1 || b[i] > 9) return 0;
        if (clues[i] != 0 && b[i] != clues[i]) return 0;
    }
    for (int r = 0; r < 9; ++r) {
        int rm = 0, cm = 0;
        for (int c = 0; c < 9; ++c) {
            int rv = 1 << b[r * 9 + c], cv = 1 << b[c * 9 + r];
            if ((rm & rv) || (cm & cv)) return 0;
            rm |= rv; cm |= cv;
        }
    }
    for (int br = 0; br < 9; br += 3) {
        for (int bc = 0; bc < 9; bc += 3) {
            int bm = 0;
            for (int dr = 0; dr < 3; ++dr) for (int dc = 0; dc < 3; ++dc) {
                int v = 1 << b[(br + dr) * 9 + (bc + dc)];
                if (bm & v) return 0;
                bm |= v;
            }
        }
    }
    return 1;
}

static int verify_nqueens_sol(int n, const int *q) {
    for (int i = 0; i < n; ++i) {
        if (q[i] < 0 || q[i] >= n) return 0;
        for (int j = i + 1; j < n; ++j) {
            int dc = q[i] - q[j];
            if (dc == 0 || dc == (j - i) || dc == (i - j)) return 0;
        }
    }
    return 1;
}

int main(void) {
    int cases = 0;
    int out_u[64], out_v[64], qsol[8];

    /* 1. Fibonacci Recursion (5) */
    assert(fibonacci_recursion(0) == 0); cases++;
    assert(fibonacci_recursion(1) == 1); cases++;
    assert(fibonacci_recursion(7) == 13); cases++;
    assert(fibonacci_recursion(10) == 55); cases++;
    assert(fibonacci_recursion(-1) == -1); cases++;

    /* 2. Tower of Hanoi (5) */
    assert(tower_of_hanoi(1, out_u, out_v) == 1 && verify_hanoi_moves(1, out_u, out_v, 1)); cases++;
    assert(tower_of_hanoi(3, out_u, out_v) == 7 && verify_hanoi_moves(3, out_u, out_v, 7)); cases++;
    assert(tower_of_hanoi(4, out_u, out_v) == 15 && verify_hanoi_moves(4, out_u, out_v, 15)); cases++;
    assert(tower_of_hanoi(0, out_u, out_v) == -1); cases++;
    assert(tower_of_hanoi(21, out_u, out_v) == -1); cases++;

    /* 3. Recursive Subsets (5) */
    int sub1[] = {9}, sub3[] = {1, 2, 3}, sub4[] = {1, 2, 3, 4}, sub_dup[] = {1, 2, 2};
    assert(recursive_subsets_count(NULL, 0) == 1); cases++;
    assert(recursive_subsets_count(sub1, 1) == 2); cases++;
    assert(recursive_subsets_count(sub3, 3) == 8); cases++;
    assert(recursive_subsets_count(sub4, 4) == 16); cases++;
    assert(recursive_subsets_count(sub_dup, 3) == 8); cases++;

    /* 4. N-Queens (5) */
    assert(solve_n_queens(1, qsol) == 1 && verify_nqueens_sol(1, qsol)); cases++;
    assert(solve_n_queens(2, qsol) == 0); cases++;
    assert(solve_n_queens(3, qsol) == 0); cases++;
    assert(solve_n_queens(4, qsol) == 2 && verify_nqueens_sol(4, qsol)); cases++;
    assert(solve_n_queens(5, qsol) == 10 && verify_nqueens_sol(5, qsol)); cases++;

    /* 5. Sudoku Solver (5) */
    const int clues1[81] = {
        5,3,0,0,7,0,0,0,0, 6,0,0,1,9,5,0,0,0, 0,9,8,0,0,0,0,6,0,
        8,0,0,0,6,0,0,0,3, 4,0,0,8,0,3,0,0,1, 7,0,0,0,2,0,0,0,6,
        0,6,0,0,0,0,2,8,0, 0,0,0,4,1,9,0,0,5, 0,0,0,0,8,0,0,7,9
    };
    int sdk1[81]; memcpy(sdk1, clues1, sizeof(sdk1));
    assert(solve_sudoku(sdk1) == 1 && verify_sudoku_valid(sdk1, clues1)); cases++;
    int sdk_solved[81]; memcpy(sdk_solved, sdk1, sizeof(sdk1));
    assert(solve_sudoku(sdk_solved) == 1 && memcmp(sdk_solved, sdk1, sizeof(sdk1)) == 0); cases++;
    const int clues2[81] = {
        0,0,0,2,6,0,7,0,1, 6,8,0,0,7,0,0,9,0, 1,9,0,0,0,4,5,0,0,
        8,2,0,1,0,0,0,4,0, 0,0,4,6,0,2,9,0,0, 0,5,0,0,0,3,0,2,8,
        0,0,9,3,0,0,0,7,4, 0,4,0,0,5,0,0,3,6, 7,0,3,0,1,8,0,0,0
    };
    int sdk2[81]; memcpy(sdk2, clues2, sizeof(sdk2));
    assert(solve_sudoku(sdk2) == 1 && verify_sudoku_valid(sdk2, clues2)); cases++;
    int sdk_bad_clue[81]; memcpy(sdk_bad_clue, clues1, sizeof(clues1)); sdk_bad_clue[2] = 5;
    assert(solve_sudoku(sdk_bad_clue) == 0); cases++;
    int sdk_bad_val[81]; memcpy(sdk_bad_val, clues1, sizeof(clues1)); sdk_bad_val[2] = 10;
    assert(solve_sudoku(sdk_bad_val) == 0); cases++;

    /* 6. Rat in a Maze (5) */
    int maze_ok[16] = {1,0,0,0, 1,1,0,1, 0,1,0,0, 1,1,1,1};
    int maze_bs[4] = {0,1, 1,1}, maze_bg[4] = {1,1, 1,0};
    int maze_wall[9] = {1,1,0, 0,0,0, 1,1,1}, maze_1[1] = {1};
    int plen = 0;
    assert(rat_in_a_maze(maze_ok, 4, 4, &plen) == 1 && plen == 7); cases++;
    assert(rat_in_a_maze(maze_bs, 2, 2, &plen) == 0); cases++;
    assert(rat_in_a_maze(maze_bg, 2, 2, &plen) == 0); cases++;
    assert(rat_in_a_maze(maze_wall, 3, 3, &plen) == 0); cases++;
    assert(rat_in_a_maze(maze_1, 1, 1, &plen) == 1 && plen == 1); cases++;

    /* 7. Permutations (5) */
    int p1[] = {1, 1, 2}, p2[] = {1, 1, 1}, p3[] = {1, 2, 3}, p4[] = {7}, p5[] = {1, 2, 2, 3};
    assert(count_unique_permutations(p1, 3) == 3); cases++;
    assert(count_unique_permutations(p2, 3) == 1); cases++;
    assert(count_unique_permutations(p3, 3) == 6); cases++;
    assert(count_unique_permutations(p4, 1) == 1); cases++;
    assert(count_unique_permutations(p5, 4) == 12); cases++;

    /* 8. Combination Sum (5) */
    int cs1[] = {2, 3, 6, 7}, cs2[] = {2, 3, 5}, cs3[] = {2}, cs4[] = {2, 2, 3}, cs_bad[] = {2, 0};
    assert(combination_sum_count(cs1, 4, 7) == 2); cases++;
    assert(combination_sum_count(cs2, 3, 8) == 3); cases++;
    assert(combination_sum_count(cs3, 1, 1) == 0); cases++;
    assert(combination_sum_count(cs4, 3, 5) == 1); cases++;
    assert(combination_sum_count(cs_bad, 2, 4) == -1); cases++;

    /* 9. Word Search (5) */
    const char grid[12] = {'A','B','C','E','S','F','C','S','A','D','E','E'};
    const char g1[1] = {'A'};
    assert(word_search(grid, 3, 4, "ABCCED") == 1); cases++;
    assert(word_search(grid, 3, 4, "SEE") == 1); cases++;
    assert(word_search(grid, 3, 4, "ABCB") == 0); cases++;
    assert(word_search(g1, 1, 1, "A") == 1); cases++;
    assert(word_search(g1, 1, 1, "B") == 0); cases++;

    /* 10. Activity Selection (5) */
    int st1[] = {1, 3, 0, 5, 8, 5}, fn1[] = {2, 4, 6, 7, 9, 9};
    int st2[] = {5, 1, 3}, fn2[] = {8, 2, 4};
    int st3[] = {1, 2, 3}, fn3[] = {10, 10, 10};
    int st4[] = {4}, fn4[] = {7};
    int st5[] = {1, 2, 3}, fn5[] = {2, 3, 4};
    assert(activity_selection(st1, fn1, 6) == 4); cases++;
    assert(activity_selection(st2, fn2, 3) == 3); cases++;
    assert(activity_selection(st3, fn3, 3) == 1); cases++;
    assert(activity_selection(st4, fn4, 1) == 1); cases++;
    assert(activity_selection(st5, fn5, 3) == 3); cases++;

    /* 11. Fractional Knapsack (5) */
    int fkw[] = {2, 3, 5, 4}, fkv[] = {12, 15, 25, 16};
    int fk1w[] = {10}, fk1v[] = {60};
    assert(fabs(fractional_knapsack(10, fkw, fkv, 4) - 52.0) < 1e-6); cases++;
    assert(fabs(fractional_knapsack(0, fkw, fkv, 4) - 0.0) < 1e-6); cases++;
    assert(fabs(fractional_knapsack(5, fk1w, fk1v, 1) - 30.0) < 1e-6); cases++;
    assert(fabs(fractional_knapsack(20, fkw, fkv, 4) - 68.0) < 1e-6); cases++;
    assert(fabs(fractional_knapsack(2, fkw, fkv, 4) - 12.0) < 1e-6); cases++;

    /* 12. Job Sequencing (5) */
    int jd1[] = {2, 1, 2, 1, 3}, jp1[] = {100, 19, 27, 25, 15}, jcnt = 0;
    int jd2[] = {1, 1, 1}, jp2[] = {10, 50, 20};
    int jd3[] = {3}, jp3[] = {45};
    int jd4[] = {3, 3, 3}, jp4[] = {10, 20, 30};
    int jd5[] = {1, 2}, jp5[] = {0, 0};
    assert(job_sequencing(jd1, jp1, 5, &jcnt) == 142 && jcnt == 3); cases++;
    assert(job_sequencing(jd2, jp2, 3, &jcnt) == 50 && jcnt == 1); cases++;
    assert(job_sequencing(jd3, jp3, 1, &jcnt) == 45 && jcnt == 1); cases++;
    assert(job_sequencing(jd4, jp4, 3, &jcnt) == 60 && jcnt == 3); cases++;
    assert(job_sequencing(jd5, jp5, 2, &jcnt) == 0); cases++;

    /* 13. Huffman Coding (5) */
    int hf1[] = {5, 9, 12, 13, 16, 45};
    int hf2[] = {10, 10, 10, 10};
    int hf3[] = {42};
    int hf4[] = {5, 9};
    int hf5[] = {1, 2, 4, 8};
    assert(huffman_weighted_path_length(hf1, 6) == 224); cases++;
    assert(huffman_weighted_path_length(hf2, 4) == 80); cases++;
    assert(huffman_weighted_path_length(hf3, 1) == 42); cases++;
    assert(huffman_weighted_path_length(hf4, 2) == 14); cases++;
    assert(huffman_weighted_path_length(hf5, 4) == 25); cases++;

    /* 14. Jump Game (5) */
    int jg1[] = {2, 3, 1, 1, 4}, jg2[] = {3, 2, 1, 0, 4}, jg3[] = {0}, jg4[] = {0, 2, 3}, jg5[] = {5, 0, 0, 0, 0};
    assert(jump_game_can_reach(jg1, 5) == 1); cases++;
    assert(jump_game_can_reach(jg2, 5) == 0); cases++;
    assert(jump_game_can_reach(jg3, 1) == 1); cases++;
    assert(jump_game_can_reach(jg4, 3) == 0); cases++;
    assert(jump_game_can_reach(jg5, 5) == 1); cases++;

    /* 15. Minimum Platforms (5) */
    int mp1a[] = {900, 940, 950, 1100, 1500, 1800}, mp1d[] = {910, 1200, 1120, 1130, 1900, 2000};
    int mp2a[] = {900, 1000, 1100}, mp2d[] = {930, 1030, 1130};
    int mp3a[] = {900, 910, 920}, mp3d[] = {1200, 1200, 1200};
    int mp4a[] = {900}, mp4d[] = {930};
    int mp5a[] = {900, 900}, mp5d[] = {900, 910};
    assert(minimum_platforms(mp1a, mp1d, 6) == 3); cases++;
    assert(minimum_platforms(mp2a, mp2d, 3) == 1); cases++;
    assert(minimum_platforms(mp3a, mp3d, 3) == 3); cases++;
    assert(minimum_platforms(mp4a, mp4d, 1) == 1); cases++;
    assert(minimum_platforms(mp5a, mp5d, 2) == 2); cases++;

    /* 16. Fibonacci DP (5) */
    assert(fibonacci_dp(0) == 0); cases++;
    assert(fibonacci_dp(1) == 1); cases++;
    assert(fibonacci_dp(10) == 55); cases++;
    assert(fibonacci_dp(20) == 6765); cases++;
    assert(fibonacci_dp(30) == 832040); cases++;

    /* 17. 0/1 Knapsack (5) */
    int kpw[] = {1, 3, 4, 5}, kpv[] = {1, 4, 5, 7};
    int kphw[] = {10, 12}, kphv[] = {50, 60};
    int kpgw[] = {3, 4, 5}, kpgv[] = {30, 50, 60};
    assert(zero_one_knapsack(7, kpw, kpv, 4) == 9); cases++;
    assert(zero_one_knapsack(0, kpw, kpv, 4) == 0); cases++;
    assert(zero_one_knapsack(5, kphw, kphv, 2) == 0); cases++;
    assert(zero_one_knapsack(10, kphw, kphv, 1) == 50); cases++;
    assert(zero_one_knapsack(8, kpgw, kpgv, 3) == 90); cases++;

    /* 18. LCS (5) */
    assert(longest_common_subsequence("ABCBDAB", "BDCABA") == 4); cases++;
    assert(longest_common_subsequence("ALGO", "ALGO") == 4); cases++;
    assert(longest_common_subsequence("ABC", "XYZ") == 0); cases++;
    assert(longest_common_subsequence("", "ABC") == 0); cases++;
    assert(longest_common_subsequence("HORSE", "ROS") == 2); cases++;

    /* 19. LIS (5) */
    int lis1[] = {10, 9, 2, 5, 3, 7, 101, 18}, lis2[] = {1, 2, 3, 4, 5};
    int lis3[] = {5, 4, 3, 2, 1}, lis4[] = {7, 7, 7, 7}, lis5[] = {42};
    assert(longest_increasing_subsequence(lis1, 8) == 4); cases++;
    assert(longest_increasing_subsequence(lis2, 5) == 5); cases++;
    assert(longest_increasing_subsequence(lis3, 5) == 1); cases++;
    assert(longest_increasing_subsequence(lis4, 4) == 1); cases++;
    assert(longest_increasing_subsequence(lis5, 1) == 1); cases++;

    /* 20. Edit Distance (5) */
    assert(edit_distance("HORSE", "ROS") == 3); cases++;
    assert(edit_distance("INTENTION", "EXECUTION") == 5); cases++;
    assert(edit_distance("SAME", "SAME") == 0); cases++;
    assert(edit_distance("", "ABC") == 3); cases++;
    assert(edit_distance("A", "B") == 1); cases++;

    /* 21. Coin Change Min (5) */
    int c1[] = {1, 2, 5}, c2[] = {2}, c3[] = {1, 3, 4}, c4[] = {5};
    assert(coin_change_minimum(c1, 3, 11) == 3); cases++;
    assert(coin_change_minimum(c2, 1, 3) == -1); cases++;
    assert(coin_change_minimum(c1, 3, 0) == 0); cases++;
    assert(coin_change_minimum(c3, 3, 6) == 2); cases++;
    assert(coin_change_minimum(c4, 1, 15) == 3); cases++;

    /* 22. Coin Change Count (5) */
    int cc4[] = {1, 2, 3}, cc5[] = {2, 5, 3, 6};
    assert(coin_change_count_ways(c1, 3, 5) == 4); cases++;
    assert(coin_change_count_ways(c1, 3, 0) == 1); cases++;
    assert(coin_change_count_ways(c2, 1, 3) == 0); cases++;
    assert(coin_change_count_ways(cc4, 3, 4) == 4); cases++;
    assert(coin_change_count_ways(cc5, 4, 10) == 5); cases++;

    /* 23. Matrix Chain Multiplication (5) */
    int d1[] = {10, 30, 5, 60}, d2[] = {40, 20, 30, 10, 30}, d3[] = {10, 20};
    int d4[] = {10, 20, 30}, d5[] = {2000, 3000, 4000};
    assert(matrix_chain_multiplication(d1, 4) == 4500); cases++;
    assert(matrix_chain_multiplication(d2, 5) == 26000); cases++;
    assert(matrix_chain_multiplication(d3, 2) == 0); cases++;
    assert(matrix_chain_multiplication(d4, 3) == 6000); cases++;
    assert(matrix_chain_multiplication(d5, 3) == 24000000000LL); cases++;

    /* 24. Rod Cutting (5) */
    int rc1[] = {1, 5, 8, 9}, rc2[] = {1, 5, 8, 9, 10, 17, 17, 20}, rc4[] = {5}, rc5[] = {2, 3, 4};
    assert(rod_cutting(4, rc1, 4) == 10); cases++;
    assert(rod_cutting(8, rc2, 8) == 22); cases++;
    assert(rod_cutting(0, rc1, 4) == 0); cases++;
    assert(rod_cutting(1, rc4, 1) == 5); cases++;
    assert(rod_cutting(3, rc5, 3) == 6); cases++;

    /* 25. Subset Sum (5) */
    int ssi[] = {3, 34, 4, 12, 5, 2}, ss_zero[] = {0, 0, 5, 5}, ss_zero2[] = {0, 0, 5};
    assert(subset_sum(ssi, 6, 9) == 1); cases++;
    assert(subset_sum(ssi, 6, 30) == 0); cases++;
    assert(subset_sum(ssi, 6, 0) == 1); cases++;
    assert(subset_sum(ss_zero, 4, 10) == 1); cases++;
    assert(subset_sum(ss_zero2, 3, 3) == 0); cases++;

    printf("ADVANCED_C_EDUCATIONAL_FIXTURES_PASS cases=%d\n", cases);
    return 0;
}
""".strip() + "\n"

    return r"""
#include "algolens/advanced.h"
#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <string.h>

static int verify_hanoi_pairs(int disks, const int *pairs, int count) {
    int pegs[3][16], top[3] = {0, 0, 0};
    for (int d = disks; d >= 1; --d) pegs[0][top[0]++] = d;
    for (int i = 0; i < count; ++i) {
        int a = pairs[2 * i] - 'A', b = pairs[2 * i + 1] - 'A';
        if (a < 0 || a > 2 || b < 0 || b > 2 || a == b || top[a] == 0) return 0;
        int disk = pegs[a][--top[a]];
        if (top[b] > 0 && pegs[b][top[b] - 1] < disk) return 0;
        pegs[b][top[b]++] = disk;
    }
    if (top[0] != 0 || top[1] != 0 || top[2] != disks) return 0;
    for (int i = 0; i < disks; ++i) if (pegs[2][i] != disks - i) return 0;
    return 1;
}

int main(void) {
    int cases = 0;
    algolens_advanced_result_t r;

    /* 1. Fibonacci Recursion (5) */
    assert(algolens_fibonacci_recursion(0, &r) == ALGOLENS_OK && r.scalar == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_recursion(1, &r) == ALGOLENS_OK && r.scalar == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_recursion(7, &r) == ALGOLENS_OK && r.scalar == 13); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_recursion(10, &r) == ALGOLENS_OK && r.scalar == 55); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_recursion(-1, &r) != ALGOLENS_OK); cases++;

    /* 2. Tower of Hanoi (5) */
    assert(algolens_tower_of_hanoi(1, &r) == ALGOLENS_OK && r.count == 1 && verify_hanoi_pairs(1, r.values, 1)); algolens_advanced_result_free(&r); cases++;
    assert(algolens_tower_of_hanoi(3, &r) == ALGOLENS_OK && r.count == 7 && verify_hanoi_pairs(3, r.values, 7)); algolens_advanced_result_free(&r); cases++;
    assert(algolens_tower_of_hanoi(4, &r) == ALGOLENS_OK && r.count == 15 && verify_hanoi_pairs(4, r.values, 15)); algolens_advanced_result_free(&r); cases++;
    assert(algolens_tower_of_hanoi(0, &r) != ALGOLENS_OK); cases++;
    assert(algolens_tower_of_hanoi(21, &r) != ALGOLENS_OK); cases++;

    /* 3. Recursive Subsets (5) */
    int sub1[] = {9}, sub3[] = {1, 2, 3}, sub4[] = {1, 2, 3, 4}, sub_dup[] = {1, 2, 2};
    assert(algolens_recursive_subsets(sub1, 0, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_recursive_subsets(sub1, 1, &r) == ALGOLENS_OK && r.count == 2); algolens_advanced_result_free(&r); cases++;
    assert(algolens_recursive_subsets(sub3, 3, &r) == ALGOLENS_OK && r.count == 8); algolens_advanced_result_free(&r); cases++;
    assert(algolens_recursive_subsets(sub4, 4, &r) == ALGOLENS_OK && r.count == 16); algolens_advanced_result_free(&r); cases++;
    assert(algolens_recursive_subsets(sub_dup, 3, &r) == ALGOLENS_OK && r.count == 8); algolens_advanced_result_free(&r); cases++;

    /* 4. N-Queens (5) */
    assert(algolens_n_queens(1, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_n_queens(2, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_n_queens(3, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_n_queens(4, &r) == ALGOLENS_OK && r.count == 2); algolens_advanced_result_free(&r); cases++;
    assert(algolens_n_queens(5, &r) == ALGOLENS_OK && r.count == 10); algolens_advanced_result_free(&r); cases++;

    /* 5. Sudoku Solver (5) */
    const int clues1[81] = {
        5,3,0,0,7,0,0,0,0, 6,0,0,1,9,5,0,0,0, 0,9,8,0,0,0,0,6,0,
        8,0,0,0,6,0,0,0,3, 4,0,0,8,0,3,0,0,1, 7,0,0,0,2,0,0,0,6,
        0,6,0,0,0,0,2,8,0, 0,0,0,4,1,9,0,0,5, 0,0,0,0,8,0,0,7,9
    };
    int sdk1[81]; memcpy(sdk1, clues1, sizeof(sdk1));
    assert(algolens_sudoku_solver(sdk1, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_sudoku_solver(sdk1, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    const int clues2[81] = {
        0,0,0,2,6,0,7,0,1, 6,8,0,0,7,0,0,9,0, 1,9,0,0,0,4,5,0,0,
        8,2,0,1,0,0,0,4,0, 0,0,4,6,0,2,9,0,0, 0,5,0,0,0,3,0,2,8,
        0,0,9,3,0,0,0,7,4, 0,4,0,0,5,0,0,3,6, 7,0,3,0,1,8,0,0,0
    };
    int sdk2[81]; memcpy(sdk2, clues2, sizeof(sdk2));
    assert(algolens_sudoku_solver(sdk2, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    int sdk_bad[81]; memcpy(sdk_bad, clues1, sizeof(clues1)); sdk_bad[2] = 5;
    assert(algolens_sudoku_solver(sdk_bad, &r) == ALGOLENS_ERR_INVALID_DOMAIN); cases++;
    int sdk_bad_val[81]; memcpy(sdk_bad_val, clues1, sizeof(clues1)); sdk_bad_val[2] = 10;
    assert(algolens_sudoku_solver(sdk_bad_val, &r) == ALGOLENS_ERR_INVALID_ARG); cases++;

    /* 6. Rat in a Maze (5) */
    int maze_ok[16] = {1,0,0,0, 1,1,0,1, 0,1,0,0, 1,1,1,1};
    int maze_bs[4] = {0,1, 1,1}, maze_bg[4] = {1,1, 1,0}, maze_wall[9] = {1,1,0, 0,0,0, 1,1,1}, maze_1[1] = {1};
    assert(algolens_rat_in_a_maze(maze_ok, 4, 4, &r) == ALGOLENS_OK && r.flag == 1 && r.count == 7); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rat_in_a_maze(maze_bs, 2, 2, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rat_in_a_maze(maze_bg, 2, 2, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rat_in_a_maze(maze_wall, 3, 3, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rat_in_a_maze(maze_1, 1, 1, &r) == ALGOLENS_OK && r.flag == 1 && r.count == 1); algolens_advanced_result_free(&r); cases++;

    /* 7. Permutations (5) */
    int p1[] = {1, 1, 2}, p2[] = {1, 1, 1}, p3[] = {1, 2, 3}, p4[] = {7}, p5[] = {1, 2, 2, 3};
    assert(algolens_permutations(p1, 3, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_permutations(p2, 3, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_permutations(p3, 3, &r) == ALGOLENS_OK && r.count == 6); algolens_advanced_result_free(&r); cases++;
    assert(algolens_permutations(p4, 1, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_permutations(p5, 4, &r) == ALGOLENS_OK && r.count == 12); algolens_advanced_result_free(&r); cases++;

    /* 8. Combination Sum (5) */
    int cs1[] = {2, 3, 6, 7}, cs2[] = {2, 3, 5}, cs3[] = {2}, cs4[] = {2, 2, 3}, cs_bad[] = {2, 0};
    assert(algolens_combination_sum(cs1, 4, 7, &r) == ALGOLENS_OK && r.count == 2); algolens_advanced_result_free(&r); cases++;
    assert(algolens_combination_sum(cs2, 3, 8, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_combination_sum(cs3, 1, 1, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_combination_sum(cs4, 3, 5, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_combination_sum(cs_bad, 2, 4, &r) != ALGOLENS_OK); cases++;

    /* 9. Word Search (5) */
    const char grid[12] = {'A','B','C','E','S','F','C','S','A','D','E','E'};
    const char g1[1] = {'A'};
    assert(algolens_word_search(grid, 3, 4, "ABCCED", &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_word_search(grid, 3, 4, "SEE", &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_word_search(grid, 3, 4, "ABCB", &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_word_search(g1, 1, 1, "A", &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_word_search(g1, 1, 1, "B", &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;

    /* 10. Activity Selection (5) */
    int st1[] = {1, 3, 0, 5, 8, 5}, fn1[] = {2, 4, 6, 7, 9, 9};
    int st2[] = {5, 1, 3}, fn2[] = {8, 2, 4};
    int st3[] = {1, 2, 3}, fn3[] = {10, 10, 10};
    int st4[] = {4}, fn4[] = {7};
    int st5[] = {1, 2, 3}, fn5[] = {2, 3, 4};
    assert(algolens_activity_selection(st1, fn1, 6, &r) == ALGOLENS_OK && r.count == 4); algolens_advanced_result_free(&r); cases++;
    assert(algolens_activity_selection(st2, fn2, 3, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_activity_selection(st3, fn3, 3, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_activity_selection(st4, fn4, 1, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_activity_selection(st5, fn5, 3, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;

    /* 11. Fractional Knapsack (5) */
    int fkw[] = {2, 3, 5, 4}, fkv[] = {12, 15, 25, 16}, fk1w[] = {10}, fk1v[] = {60};
    assert(algolens_fractional_knapsack(10, fkw, fkv, 4, &r) == ALGOLENS_OK && fabs(r.decimal_value - 52.0) < 1e-6); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fractional_knapsack(0, fkw, fkv, 4, &r) == ALGOLENS_OK && fabs(r.decimal_value - 0.0) < 1e-6); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fractional_knapsack(5, fk1w, fk1v, 1, &r) == ALGOLENS_OK && fabs(r.decimal_value - 30.0) < 1e-6); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fractional_knapsack(20, fkw, fkv, 4, &r) == ALGOLENS_OK && fabs(r.decimal_value - 68.0) < 1e-6); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fractional_knapsack(2, fkw, fkv, 4, &r) == ALGOLENS_OK && fabs(r.decimal_value - 12.0) < 1e-6); algolens_advanced_result_free(&r); cases++;

    /* 12. Job Sequencing (5) */
    int jd1[] = {2, 1, 2, 1, 3}, jp1[] = {100, 19, 27, 25, 15};
    int jd2[] = {1, 1, 1}, jp2[] = {10, 50, 20}, jd3[] = {3}, jp3[] = {45};
    int jd4[] = {3, 3, 3}, jp4[] = {10, 20, 30}, jd5[] = {1, 2}, jp5[] = {0, 0};
    assert(algolens_job_sequencing(jd1, jp1, 5, &r) == ALGOLENS_OK && r.scalar == 142 && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_job_sequencing(jd2, jp2, 3, &r) == ALGOLENS_OK && r.scalar == 50 && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_job_sequencing(jd3, jp3, 1, &r) == ALGOLENS_OK && r.scalar == 45 && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_job_sequencing(jd4, jp4, 3, &r) == ALGOLENS_OK && r.scalar == 60 && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_job_sequencing(jd5, jp5, 2, &r) == ALGOLENS_OK && r.scalar == 0); algolens_advanced_result_free(&r); cases++;

    /* 13. Huffman Coding (5) */
    int hf1[] = {5, 9, 12, 13, 16, 45}, hf2[] = {10, 10, 10, 10}, hf3[] = {42}, hf4[] = {5, 9}, hf5[] = {1, 2, 4, 8};
    assert(algolens_huffman_coding(hf1, 6, &r) == ALGOLENS_OK && r.scalar == 224); algolens_advanced_result_free(&r); cases++;
    assert(algolens_huffman_coding(hf2, 4, &r) == ALGOLENS_OK && r.scalar == 80); algolens_advanced_result_free(&r); cases++;
    assert(algolens_huffman_coding(hf3, 1, &r) == ALGOLENS_OK && r.scalar == 42); algolens_advanced_result_free(&r); cases++;
    assert(algolens_huffman_coding(hf4, 2, &r) == ALGOLENS_OK && r.scalar == 14); algolens_advanced_result_free(&r); cases++;
    assert(algolens_huffman_coding(hf5, 4, &r) == ALGOLENS_OK && r.scalar == 25); algolens_advanced_result_free(&r); cases++;

    /* 14. Jump Game (5) */
    int jg1[] = {2, 3, 1, 1, 4}, jg2[] = {3, 2, 1, 0, 4}, jg3[] = {0}, jg4[] = {0, 2, 3}, jg5[] = {5, 0, 0, 0, 0};
    assert(algolens_jump_game(jg1, 5, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_jump_game(jg2, 5, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_jump_game(jg3, 1, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_jump_game(jg4, 3, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_jump_game(jg5, 5, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;

    /* 15. Minimum Platforms (5) */
    int mp1a[] = {900, 940, 950, 1100, 1500, 1800}, mp1d[] = {910, 1200, 1120, 1130, 1900, 2000};
    int mp2a[] = {900, 1000, 1100}, mp2d[] = {930, 1030, 1130};
    int mp3a[] = {900, 910, 920}, mp3d[] = {1200, 1200, 1200};
    int mp4a[] = {900}, mp4d[] = {930}, mp5a[] = {900, 900}, mp5d[] = {900, 910};
    assert(algolens_minimum_platforms(mp1a, mp1d, 6, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_minimum_platforms(mp2a, mp2d, 3, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_minimum_platforms(mp3a, mp3d, 3, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_minimum_platforms(mp4a, mp4d, 1, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_minimum_platforms(mp5a, mp5d, 2, &r) == ALGOLENS_OK && r.count == 2); algolens_advanced_result_free(&r); cases++;

    /* 16. Fibonacci DP (5) */
    assert(algolens_fibonacci_dp(0, &r) == ALGOLENS_OK && r.scalar == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_dp(1, &r) == ALGOLENS_OK && r.scalar == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_dp(10, &r) == ALGOLENS_OK && r.scalar == 55); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_dp(20, &r) == ALGOLENS_OK && r.scalar == 6765); algolens_advanced_result_free(&r); cases++;
    assert(algolens_fibonacci_dp(30, &r) == ALGOLENS_OK && r.scalar == 832040); algolens_advanced_result_free(&r); cases++;

    /* 17. 0/1 Knapsack (5) */
    int kpw[] = {1, 3, 4, 5}, kpv[] = {1, 4, 5, 7}, kphw[] = {10, 12}, kphv[] = {50, 60}, kpgw[] = {3, 4, 5}, kpgv[] = {30, 50, 60};
    assert(algolens_zero_one_knapsack(7, kpw, kpv, 4, &r) == ALGOLENS_OK && r.count == 9); algolens_advanced_result_free(&r); cases++;
    assert(algolens_zero_one_knapsack(0, kpw, kpv, 4, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_zero_one_knapsack(5, kphw, kphv, 2, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_zero_one_knapsack(10, kphw, kphv, 1, &r) == ALGOLENS_OK && r.count == 50); algolens_advanced_result_free(&r); cases++;
    assert(algolens_zero_one_knapsack(8, kpgw, kpgv, 3, &r) == ALGOLENS_OK && r.count == 90); algolens_advanced_result_free(&r); cases++;

    /* 18. LCS (5) */
    assert(algolens_longest_common_subsequence("ABCBDAB", "BDCABA", &r) == ALGOLENS_OK && r.count == 4); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_common_subsequence("ALGO", "ALGO", &r) == ALGOLENS_OK && r.count == 4); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_common_subsequence("ABC", "XYZ", &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_common_subsequence("", "ABC", &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_common_subsequence("HORSE", "ROS", &r) == ALGOLENS_OK && r.count == 2); algolens_advanced_result_free(&r); cases++;

    /* 19. LIS (5) */
    int lis1[] = {10, 9, 2, 5, 3, 7, 101, 18}, lis2[] = {1, 2, 3, 4, 5};
    int lis3[] = {5, 4, 3, 2, 1}, lis4[] = {7, 7, 7, 7}, lis5[] = {42};
    assert(algolens_longest_increasing_subsequence(lis1, 8, &r) == ALGOLENS_OK && r.count == 4); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_increasing_subsequence(lis2, 5, &r) == ALGOLENS_OK && r.count == 5); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_increasing_subsequence(lis3, 5, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_increasing_subsequence(lis4, 4, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_longest_increasing_subsequence(lis5, 1, &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;

    /* 20. Edit Distance (5) */
    assert(algolens_edit_distance("HORSE", "ROS", &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_edit_distance("INTENTION", "EXECUTION", &r) == ALGOLENS_OK && r.count == 5); algolens_advanced_result_free(&r); cases++;
    assert(algolens_edit_distance("SAME", "SAME", &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_edit_distance("", "ABC", &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_edit_distance("A", "B", &r) == ALGOLENS_OK && r.count == 1); algolens_advanced_result_free(&r); cases++;

    /* 21. Coin Change Min (5) */
    int c1[] = {1, 2, 5}, c2[] = {2}, c3[] = {1, 3, 4}, c4[] = {5};
    assert(algolens_coin_change_minimum(c1, 3, 11, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_minimum(c2, 1, 3, &r) == ALGOLENS_OK && r.count == -1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_minimum(c1, 3, 0, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_minimum(c3, 3, 6, &r) == ALGOLENS_OK && r.count == 2); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_minimum(c4, 1, 15, &r) == ALGOLENS_OK && r.count == 3); algolens_advanced_result_free(&r); cases++;

    /* 22. Coin Change Count (5) */
    int cc4[] = {1, 2, 3}, cc5[] = {2, 5, 3, 6};
    assert(algolens_coin_change_count(c1, 3, 5, &r) == ALGOLENS_OK && r.scalar == 4); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_count(c1, 3, 0, &r) == ALGOLENS_OK && r.scalar == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_count(c2, 1, 3, &r) == ALGOLENS_OK && r.scalar == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_count(cc4, 3, 4, &r) == ALGOLENS_OK && r.scalar == 4); algolens_advanced_result_free(&r); cases++;
    assert(algolens_coin_change_count(cc5, 4, 10, &r) == ALGOLENS_OK && r.scalar == 5); algolens_advanced_result_free(&r); cases++;

    /* 23. Matrix Chain Multiplication (5) */
    int d1[] = {10, 30, 5, 60}, d2[] = {40, 20, 30, 10, 30}, d3[] = {10, 20}, d4[] = {10, 20, 30}, d5[] = {2000, 3000, 4000};
    assert(algolens_matrix_chain_multiplication(d1, 4, &r) == ALGOLENS_OK && r.scalar == 4500); algolens_advanced_result_free(&r); cases++;
    assert(algolens_matrix_chain_multiplication(d2, 5, &r) == ALGOLENS_OK && r.scalar == 26000); algolens_advanced_result_free(&r); cases++;
    assert(algolens_matrix_chain_multiplication(d3, 2, &r) == ALGOLENS_OK && r.scalar == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_matrix_chain_multiplication(d4, 3, &r) == ALGOLENS_OK && r.scalar == 6000); algolens_advanced_result_free(&r); cases++;
    assert(algolens_matrix_chain_multiplication(d5, 3, &r) == ALGOLENS_OK && r.scalar == 24000000000LL); algolens_advanced_result_free(&r); cases++;

    /* 24. Rod Cutting (5) */
    int rc1[] = {1, 5, 8, 9}, rc2[] = {1, 5, 8, 9, 10, 17, 17, 20}, rc4[] = {5}, rc5[] = {2, 3, 4};
    assert(algolens_rod_cutting(4, rc1, 4, &r) == ALGOLENS_OK && r.count == 10); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rod_cutting(8, rc2, 8, &r) == ALGOLENS_OK && r.count == 22); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rod_cutting(0, rc1, 4, &r) == ALGOLENS_OK && r.count == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rod_cutting(1, rc4, 1, &r) == ALGOLENS_OK && r.count == 5); algolens_advanced_result_free(&r); cases++;
    assert(algolens_rod_cutting(3, rc5, 3, &r) == ALGOLENS_OK && r.count == 6); algolens_advanced_result_free(&r); cases++;

    /* 25. Subset Sum (5) */
    int ssi[] = {3, 34, 4, 12, 5, 2}, ss_zero[] = {0, 0, 5, 5}, ss_zero2[] = {0, 0, 5};
    assert(algolens_subset_sum(ssi, 6, 9, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_subset_sum(ssi, 6, 30, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;
    assert(algolens_subset_sum(ssi, 6, 0, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_subset_sum(ss_zero, 4, 10, &r) == ALGOLENS_OK && r.flag == 1); algolens_advanced_result_free(&r); cases++;
    assert(algolens_subset_sum(ss_zero2, 3, 3, &r) == ALGOLENS_OK && r.flag == 0); algolens_advanced_result_free(&r); cases++;

    printf("ADVANCED_C_LIB_FIXTURES_PASS cases=%d\n", cases);
    return 0;
}
""".strip() + "\n"


def cpp_code(educational=False):
    if not educational:
        return r"""
#include "algolens/advanced.hpp"
#include <cassert>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>
using namespace algolens::advanced;

static bool verify_hanoi_pairs(int disks, const std::vector<int> &pairs, int count) {
    if (static_cast<int>(pairs.size()) != count * 2) return false;
    std::vector<std::vector<int>> pegs(3);
    for (int d = disks; d >= 1; --d) pegs[0].push_back(d);
    for (int i = 0; i < count; ++i) {
        int a = pairs[2 * i] - 'A', b = pairs[2 * i + 1] - 'A';
        if (a < 0 || a > 2 || b < 0 || b > 2 || a == b || pegs[a].empty()) return false;
        int disk = pegs[a].back(); pegs[a].pop_back();
        if (!pegs[b].empty() && pegs[b].back() < disk) return false;
        pegs[b].push_back(disk);
    }
    return pegs[0].empty() && pegs[1].empty() && static_cast<int>(pegs[2].size()) == disks;
}

static bool verify_sudoku_cpp(const std::vector<std::vector<int>> &b, const std::vector<std::vector<int>> &clues) {
    for (int r = 0; r < 9; ++r) {
        int rm = 0, cm = 0;
        for (int c = 0; c < 9; ++c) {
            if (b[r][c] < 1 || b[r][c] > 9) return false;
            if (clues[r][c] != 0 && b[r][c] != clues[r][c]) return false;
            if ((rm & (1 << b[r][c])) || (cm & (1 << b[c][r]))) return false;
            rm |= (1 << b[r][c]); cm |= (1 << b[c][r]);
        }
    }
    return true;
}

int main() {
    int cases = 0;

    // 1. Fibonacci Recursion (5)
    assert(fibonacci_recursion(0).scalar == 0); cases++;
    assert(fibonacci_recursion(1).scalar == 1); cases++;
    assert(fibonacci_recursion(7).scalar == 13); cases++;
    assert(fibonacci_recursion(10).scalar == 55); cases++;
    { bool threw = false; try { fibonacci_recursion(-1); } catch (const std::invalid_argument &) { threw = true; } assert(threw); cases++; }

    // 2. Tower of Hanoi (5)
    { auto r = tower_of_hanoi(1); assert(r.count == 1 && verify_hanoi_pairs(1, r.values, 1)); cases++; }
    { auto r = tower_of_hanoi(3); assert(r.count == 7 && verify_hanoi_pairs(3, r.values, 7)); cases++; }
    { auto r = tower_of_hanoi(4); assert(r.count == 15 && verify_hanoi_pairs(4, r.values, 15)); cases++; }
    { bool threw = false; try { tower_of_hanoi(0); } catch (const std::invalid_argument &) { threw = true; } assert(threw); cases++; }
    { bool threw = false; try { tower_of_hanoi(21); } catch (const std::invalid_argument &) { threw = true; } assert(threw); cases++; }

    // 3. Recursive Subsets (5)
    assert(recursive_subsets({}).count == 1); cases++;
    assert(recursive_subsets({9}).count == 2); cases++;
    assert(recursive_subsets({1, 2, 3}).count == 8); cases++;
    assert(recursive_subsets({1, 2, 3, 4}).count == 16); cases++;
    assert(recursive_subsets({1, 2, 2}).count == 8); cases++;

    // 4. N-Queens (5)
    assert(n_queens(1).count == 1); cases++;
    assert(n_queens(2).count == 0); cases++;
    assert(n_queens(3).count == 0); cases++;
    assert(n_queens(4).count == 2); cases++;
    assert(n_queens(5).count == 10); cases++;

    // 5. Sudoku Solver (5)
    std::vector<std::vector<int>> clues1 = {
        {5,3,0,0,7,0,0,0,0},{6,0,0,1,9,5,0,0,0},{0,9,8,0,0,0,0,6,0},
        {8,0,0,0,6,0,0,0,3},{4,0,0,8,0,3,0,0,1},{7,0,0,0,2,0,0,0,6},
        {0,6,0,0,0,0,2,8,0},{0,0,0,4,1,9,0,0,5},{0,0,0,0,8,0,0,7,9}
    };
    auto sdk1 = clues1;
    assert(sudoku_solver(sdk1).flag && verify_sudoku_cpp(sdk1, clues1)); cases++;
    auto sdk_solved = sdk1;
    assert(sudoku_solver(sdk_solved).flag && sdk_solved == sdk1); cases++;
    std::vector<std::vector<int>> clues2 = {
        {0,0,0,2,6,0,7,0,1},{6,8,0,0,7,0,0,9,0},{1,9,0,0,0,4,5,0,0},
        {8,2,0,1,0,0,0,4,0},{0,0,4,6,0,2,9,0,0},{0,5,0,0,0,3,0,2,8},
        {0,0,9,3,0,0,0,7,4},{0,4,0,0,5,0,0,3,6},{7,0,3,0,1,8,0,0,0}
    };
    auto sdk2 = clues2;
    assert(sudoku_solver(sdk2).flag && verify_sudoku_cpp(sdk2, clues2)); cases++;
    auto sdk_bad = clues1; sdk_bad[0][2] = 5;
    { bool threw = false; try { auto res = sudoku_solver(sdk_bad); if (!res.flag) threw = true; } catch (const std::invalid_argument &) { threw = true; } assert(threw); cases++; }
    auto sdk_bad_val = clues1; sdk_bad_val[0][2] = 10;
    { bool threw = false; try { auto res = sudoku_solver(sdk_bad_val); if (!res.flag) threw = true; } catch (const std::invalid_argument &) { threw = true; } assert(threw); cases++; }

    // 6. Rat in a Maze (5)
    assert(rat_in_a_maze({{1,0,0,0},{1,1,0,1},{0,1,0,0},{1,1,1,1}}).flag); cases++;
    assert(!rat_in_a_maze({{0,1},{1,1}}).flag); cases++;
    assert(!rat_in_a_maze({{1,1},{1,0}}).flag); cases++;
    assert(!rat_in_a_maze({{1,1,0},{0,0,0},{1,1,1}}).flag); cases++;
    assert(rat_in_a_maze({{1}}).flag); cases++;

    // 7. Permutations (5)
    assert(permutations({1, 1, 2}).count == 3); cases++;
    assert(permutations({1, 1, 1}).count == 1); cases++;
    assert(permutations({1, 2, 3}).count == 6); cases++;
    assert(permutations({7}).count == 1); cases++;
    assert(permutations({1, 2, 2, 3}).count == 12); cases++;

    // 8. Combination Sum (5)
    assert(combination_sum({2, 3, 6, 7}, 7).count == 2); cases++;
    assert(combination_sum({2, 3, 5}, 8).count == 3); cases++;
    assert(combination_sum({2}, 1).count == 0); cases++;
    assert(combination_sum({2, 2, 3}, 5).count == 1); cases++;
    { bool threw = false; try { combination_sum({2, 0}, 4); } catch (const std::invalid_argument &) { threw = true; } assert(threw); cases++; }

    // 9. Word Search (5)
    std::vector<std::string> grid = {"ABCE", "SFCS", "ADEE"};
    assert(word_search(grid, "ABCCED").flag); cases++;
    assert(word_search(grid, "SEE").flag); cases++;
    assert(!word_search(grid, "ABCB").flag); cases++;
    assert(word_search({"A"}, "A").flag); cases++;
    assert(!word_search({"A"}, "B").flag); cases++;

    // 10. Activity Selection (5)
    assert(activity_selection({{1,2},{3,4},{0,6},{5,7},{8,9},{5,9}}).count == 4); cases++;
    assert(activity_selection({{5,8},{1,2},{3,4}}).count == 3); cases++;
    assert(activity_selection({{1,10},{2,10},{3,10}}).count == 1); cases++;
    assert(activity_selection({{4,7}}).count == 1); cases++;
    assert(activity_selection({{1,2},{2,3},{3,4}}).count == 3); cases++;

    // 11. Fractional Knapsack (5)
    assert(std::fabs(fractional_knapsack(10, {{2,12},{3,15},{5,25},{4,16}}).decimal_value - 52.0) < 1e-6); cases++;
    assert(std::fabs(fractional_knapsack(0, {{2,12},{3,15}}).decimal_value - 0.0) < 1e-6); cases++;
    assert(std::fabs(fractional_knapsack(5, {{10,60}}).decimal_value - 30.0) < 1e-6); cases++;
    assert(std::fabs(fractional_knapsack(20, {{2,12},{3,15},{5,25},{4,16}}).decimal_value - 68.0) < 1e-6); cases++;
    assert(std::fabs(fractional_knapsack(2, {{2,12},{3,15}}).decimal_value - 12.0) < 1e-6); cases++;

    // 12. Job Sequencing (5)
    assert(job_sequencing({{2,100},{1,19},{2,27},{1,25},{3,15}}).scalar == 142); cases++;
    assert(job_sequencing({{1,10},{1,50},{1,20}}).scalar == 50); cases++;
    assert(job_sequencing({{3,45}}).scalar == 45); cases++;
    assert(job_sequencing({{3,10},{3,20},{3,30}}).scalar == 60); cases++;
    assert(job_sequencing({{1,0},{2,0}}).scalar == 0); cases++;

    // 13. Huffman Coding (5)
    assert(huffman_coding({5, 9, 12, 13, 16, 45}).scalar == 224); cases++;
    assert(huffman_coding({10, 10, 10, 10}).scalar == 80); cases++;
    assert(huffman_coding({42}).scalar == 42); cases++;
    assert(huffman_coding({5, 9}).scalar == 14); cases++;
    assert(huffman_coding({1, 2, 4, 8}).scalar == 25); cases++;

    // 14. Jump Game (5)
    assert(jump_game({2, 3, 1, 1, 4}).flag); cases++;
    assert(!jump_game({3, 2, 1, 0, 4}).flag); cases++;
    assert(jump_game({0}).flag); cases++;
    assert(!jump_game({0, 2, 3}).flag); cases++;
    assert(jump_game({5, 0, 0, 0, 0}).flag); cases++;

    // 15. Minimum Platforms (5)
    assert(minimum_platforms({900,940,950,1100,1500,1800}, {910,1200,1120,1130,1900,2000}).count == 3); cases++;
    assert(minimum_platforms({900,1000,1100}, {930,1030,1130}).count == 1); cases++;
    assert(minimum_platforms({900,910,920}, {1200,1200,1200}).count == 3); cases++;
    assert(minimum_platforms({900}, {930}).count == 1); cases++;
    assert(minimum_platforms({900,900}, {900,910}).count == 2); cases++;

    // 16. Fibonacci DP (5)
    assert(fibonacci_dp(0).scalar == 0); cases++;
    assert(fibonacci_dp(1).scalar == 1); cases++;
    assert(fibonacci_dp(10).scalar == 55); cases++;
    assert(fibonacci_dp(20).scalar == 6765); cases++;
    assert(fibonacci_dp(30).scalar == 832040); cases++;

    // 17. 0/1 Knapsack (5)
    assert(zero_one_knapsack(7, {1,3,4,5}, {1,4,5,7}).count == 9); cases++;
    assert(zero_one_knapsack(0, {1,3,4,5}, {1,4,5,7}).count == 0); cases++;
    assert(zero_one_knapsack(5, {10,12}, {50,60}).count == 0); cases++;
    assert(zero_one_knapsack(10, {10}, {50}).count == 50); cases++;
    assert(zero_one_knapsack(8, {3,4,5}, {30,50,60}).count == 90); cases++;

    // 18. LCS (5)
    assert(longest_common_subsequence("ABCBDAB", "BDCABA").count == 4); cases++;
    assert(longest_common_subsequence("ALGO", "ALGO").count == 4); cases++;
    assert(longest_common_subsequence("ABC", "XYZ").count == 0); cases++;
    assert(longest_common_subsequence("", "ABC").count == 0); cases++;
    assert(longest_common_subsequence("HORSE", "ROS").count == 2); cases++;

    // 19. LIS (5)
    assert(longest_increasing_subsequence({10,9,2,5,3,7,101,18}).count == 4); cases++;
    assert(longest_increasing_subsequence({1,2,3,4,5}).count == 5); cases++;
    assert(longest_increasing_subsequence({5,4,3,2,1}).count == 1); cases++;
    assert(longest_increasing_subsequence({7,7,7,7}).count == 1); cases++;
    assert(longest_increasing_subsequence({42}).count == 1); cases++;

    // 20. Edit Distance (5)
    assert(edit_distance("HORSE", "ROS").count == 3); cases++;
    assert(edit_distance("INTENTION", "EXECUTION").count == 5); cases++;
    assert(edit_distance("SAME", "SAME").count == 0); cases++;
    assert(edit_distance("", "ABC").count == 3); cases++;
    assert(edit_distance("A", "B").count == 1); cases++;

    // 21. Coin Change Min (5)
    assert(coin_change_minimum({1,2,5}, 11).count == 3); cases++;
    assert(coin_change_minimum({2}, 3).count == -1); cases++;
    assert(coin_change_minimum({1,2,5}, 0).count == 0); cases++;
    assert(coin_change_minimum({1,3,4}, 6).count == 2); cases++;
    assert(coin_change_minimum({5}, 15).count == 3); cases++;

    // 22. Coin Change Count (5)
    assert(coin_change_count({1,2,5}, 5).scalar == 4); cases++;
    assert(coin_change_count({1,2,5}, 0).scalar == 1); cases++;
    assert(coin_change_count({2}, 3).scalar == 0); cases++;
    assert(coin_change_count({1,2,3}, 4).scalar == 4); cases++;
    assert(coin_change_count({2,5,3,6}, 10).scalar == 5); cases++;

    // 23. Matrix Chain Multiplication (5)
    assert(matrix_chain_multiplication({10,30,5,60}).scalar == 4500); cases++;
    assert(matrix_chain_multiplication({40,20,30,10,30}).scalar == 26000); cases++;
    assert(matrix_chain_multiplication({10,20}).scalar == 0); cases++;
    assert(matrix_chain_multiplication({10,20,30}).scalar == 6000); cases++;
    assert(matrix_chain_multiplication({2000,3000,4000}).scalar == 24000000000LL); cases++;

    // 24. Rod Cutting (5)
    assert(rod_cutting(4, {1,5,8,9}).count == 10); cases++;
    assert(rod_cutting(8, {1,5,8,9,10,17,17,20}).count == 22); cases++;
    assert(rod_cutting(0, {1,5,8,9}).count == 0); cases++;
    assert(rod_cutting(1, {5}).count == 5); cases++;
    assert(rod_cutting(3, {2,3,4}).count == 6); cases++;

    // 25. Subset Sum (5)
    assert(subset_sum({3,34,4,12,5,2}, 9).flag); cases++;
    assert(!subset_sum({3,34,4,12,5,2}, 30).flag); cases++;
    assert(subset_sum({3,34,4,12,5,2}, 0).flag); cases++;
    assert(subset_sum({0,0,5,5}, 10).flag); cases++;
    assert(!subset_sum({0,0,5}, 3).flag); cases++;

    std::cout << "ADVANCED_CPP_LIB_FIXTURES_PASS cases=" << cases << std::endl;
    return 0;
}
""".strip() + "\n"
    return r"""
#include <cassert>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

std::int64_t fibonacciRecursion(int n);
std::vector<std::pair<char, char>> towerOfHanoi(int disks);
std::vector<std::vector<int>> recursiveSubsets(const std::vector<int>& arr);
std::vector<std::vector<int>> solveNQueens(int n);
bool solveSudoku(std::vector<std::vector<int>>& board);
std::vector<std::pair<int, int>> ratInAMaze(const std::vector<std::vector<int>>& maze);
std::vector<std::vector<int>> uniquePermutations(std::vector<int> items);
std::vector<std::vector<int>> combinationSum(std::vector<int> candidates, int target);
bool wordSearch(const std::vector<std::string>& grid, const std::string& word);
int activitySelection(std::vector<std::pair<int, int>> activities);
double fractionalKnapsack(int capacity, std::vector<std::pair<int, int>> items);
int jobSequencing(std::vector<std::pair<int, int>> jobs);
std::int64_t huffmanWeightedPathLength(const std::vector<int>& freqs);
bool jumpGameCanReach(const std::vector<int>& nums);
int minimumPlatforms(std::vector<int> arrivals, std::vector<int> departures);
std::int64_t fibonacciDp(int n);
int zeroOneKnapsack(int capacity, const std::vector<int>& weights, const std::vector<int>& values);
int longestCommonSubsequence(const std::string& a, const std::string& b);
int longestIncreasingSubsequence(const std::vector<int>& nums);
int editDistance(const std::string& a, const std::string& b);
int coinChangeMinimum(const std::vector<int>& coins, int amount);
std::int64_t coinChangeCountWays(const std::vector<int>& coins, int amount);
std::int64_t matrixChainMultiplication(const std::vector<int>& dims);
int rodCutting(int length, const std::vector<int>& prices);
bool subsetSum(const std::vector<int>& items, int target);

static bool verify_hanoi(int disks, const std::vector<std::pair<char, char>>& moves) {
    std::vector<std::vector<int>> pegs(3);
    for (int d = disks; d >= 1; --d) pegs[0].push_back(d);
    for (size_t i = 0; i < moves.size(); ++i) {
        int a = moves[i].first - 'A', b = moves[i].second - 'A';
        if (a < 0 || a > 2 || b < 0 || b > 2 || a == b || pegs[a].empty()) return false;
        int disk = pegs[a].back(); pegs[a].pop_back();
        if (!pegs[b].empty() && pegs[b].back() < disk) return false;
        pegs[b].push_back(disk);
    }
    return pegs[0].empty() && pegs[1].empty() && static_cast<int>(pegs[2].size()) == disks;
}

static bool verify_sudoku(const std::vector<std::vector<int>>& b, const std::vector<std::vector<int>>& clues) {
    for (int r = 0; r < 9; ++r) {
        int rm = 0, cm = 0;
        for (int c = 0; c < 9; ++c) {
            if (b[r][c] < 1 || b[r][c] > 9) return false;
            if (clues[r][c] != 0 && b[r][c] != clues[r][c]) return false;
            if ((rm & (1 << b[r][c])) || (cm & (1 << b[c][r]))) return false;
            rm |= (1 << b[r][c]); cm |= (1 << b[c][r]);
        }
    }
    return true;
}

static bool verify_nqueens(int n, const std::vector<int>& q) {
    if (static_cast<int>(q.size()) != n) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (q[i] == q[j] || std::abs(q[i] - q[j]) == j - i) return false;
    return true;
}

int main() {
    int cases = 0;

    // 1. Fibonacci Recursion (5)
    assert(fibonacciRecursion(0) == 0); cases++;
    assert(fibonacciRecursion(1) == 1); cases++;
    assert(fibonacciRecursion(7) == 13); cases++;
    assert(fibonacciRecursion(10) == 55); cases++;
    { bool threw = false; try { fibonacciRecursion(-1); } catch (const std::invalid_argument&) { threw = true; } assert(threw); cases++; }

    // 2. Tower of Hanoi (5)
    assert(towerOfHanoi(1).size() == 1 && verify_hanoi(1, towerOfHanoi(1))); cases++;
    assert(towerOfHanoi(3).size() == 7 && verify_hanoi(3, towerOfHanoi(3))); cases++;
    assert(towerOfHanoi(4).size() == 15 && verify_hanoi(4, towerOfHanoi(4))); cases++;
    assert(towerOfHanoi(0).empty()); cases++;
    assert(towerOfHanoi(21).empty()); cases++;

    // 3. Recursive Subsets (5)
    assert(recursiveSubsets({}).size() == 1); cases++;
    assert(recursiveSubsets({9}).size() == 2); cases++;
    assert(recursiveSubsets({1, 2, 3}).size() == 8); cases++;
    assert(recursiveSubsets({1, 2, 3, 4}).size() == 16); cases++;
    assert(recursiveSubsets({1, 2, 2}).size() == 8); cases++;

    // 4. N-Queens (5)
    assert(solveNQueens(1).size() == 1 && verify_nqueens(1, solveNQueens(1)[0])); cases++;
    assert(solveNQueens(2).empty()); cases++;
    assert(solveNQueens(3).empty()); cases++;
    assert(solveNQueens(4).size() == 2 && verify_nqueens(4, solveNQueens(4)[0])); cases++;
    assert(solveNQueens(5).size() == 10 && verify_nqueens(5, solveNQueens(5)[0])); cases++;

    // 5. Sudoku Solver (5)
    std::vector<std::vector<int>> clues1 = {
        {5,3,0,0,7,0,0,0,0},{6,0,0,1,9,5,0,0,0},{0,9,8,0,0,0,0,6,0},
        {8,0,0,0,6,0,0,0,3},{4,0,0,8,0,3,0,0,1},{7,0,0,0,2,0,0,0,6},
        {0,6,0,0,0,0,2,8,0},{0,0,0,4,1,9,0,0,5},{0,0,0,0,8,0,0,7,9}
    };
    auto sdk1 = clues1;
    assert(solveSudoku(sdk1) && verify_sudoku(sdk1, clues1)); cases++;
    auto sdk_solved = sdk1;
    assert(solveSudoku(sdk_solved) && sdk_solved == sdk1); cases++;
    std::vector<std::vector<int>> clues2 = {
        {0,0,0,2,6,0,7,0,1},{6,8,0,0,7,0,0,9,0},{1,9,0,0,0,4,5,0,0},
        {8,2,0,1,0,0,0,4,0},{0,0,4,6,0,2,9,0,0},{0,5,0,0,0,3,0,2,8},
        {0,0,9,3,0,0,0,7,4},{0,4,0,0,5,0,0,3,6},{7,0,3,0,1,8,0,0,0}
    };
    auto sdk2 = clues2;
    assert(solveSudoku(sdk2) && verify_sudoku(sdk2, clues2)); cases++;
    auto sdk_bad = clues1; sdk_bad[0][2] = 5;
    assert(!solveSudoku(sdk_bad)); cases++;
    auto sdk_bad_val = clues1; sdk_bad_val[0][2] = 10;
    assert(!solveSudoku(sdk_bad_val)); cases++;

    // 6. Rat in a Maze (5)
    assert(ratInAMaze({{1,0,0,0},{1,1,0,1},{0,1,0,0},{1,1,1,1}}).size() == 7); cases++;
    assert(ratInAMaze({{0,1},{1,1}}).empty()); cases++;
    assert(ratInAMaze({{1,1},{1,0}}).empty()); cases++;
    assert(ratInAMaze({{1,1,0},{0,0,0},{1,1,1}}).empty()); cases++;
    assert(ratInAMaze({{1}}).size() == 1); cases++;

    // 7. Permutations (5)
    assert(uniquePermutations({1, 1, 2}).size() == 3); cases++;
    assert(uniquePermutations({1, 1, 1}).size() == 1); cases++;
    assert(uniquePermutations({1, 2, 3}).size() == 6); cases++;
    assert(uniquePermutations({7}).size() == 1); cases++;
    assert(uniquePermutations({1, 2, 2, 3}).size() == 12); cases++;

    // 8. Combination Sum (5)
    assert(combinationSum({2, 3, 6, 7}, 7).size() == 2); cases++;
    assert(combinationSum({2, 3, 5}, 8).size() == 3); cases++;
    assert(combinationSum({2}, 1).empty()); cases++;
    assert(combinationSum({2, 2, 3}, 5).size() == 1); cases++;
    assert(combinationSum({2, 0}, 4).empty()); cases++;

    // 9. Word Search (5)
    std::vector<std::string> grid = {"ABCE", "SFCS", "ADEE"};
    assert(wordSearch(grid, "ABCCED")); cases++;
    assert(wordSearch(grid, "SEE")); cases++;
    assert(!wordSearch(grid, "ABCB")); cases++;
    assert(wordSearch({"A"}, "A")); cases++;
    assert(!wordSearch({"A"}, "B")); cases++;

    // 10. Activity Selection (5)
    assert(activitySelection({{1,2},{3,4},{0,6},{5,7},{8,9},{5,9}}) == 4); cases++;
    assert(activitySelection({{5,8},{1,2},{3,4}}) == 3); cases++;
    assert(activitySelection({{1,10},{2,10},{3,10}}) == 1); cases++;
    assert(activitySelection({{4,7}}) == 1); cases++;
    assert(activitySelection({{1,2},{2,3},{3,4}}) == 3); cases++;

    // 11. Fractional Knapsack (5)
    assert(std::fabs(fractionalKnapsack(10, {{2,12},{3,15},{5,25},{4,16}}) - 52.0) < 1e-6); cases++;
    assert(std::fabs(fractionalKnapsack(0, {{2,12},{3,15}}) - 0.0) < 1e-6); cases++;
    assert(std::fabs(fractionalKnapsack(5, {{10,60}}) - 30.0) < 1e-6); cases++;
    assert(std::fabs(fractionalKnapsack(20, {{2,12},{3,15},{5,25},{4,16}}) - 68.0) < 1e-6); cases++;
    assert(std::fabs(fractionalKnapsack(2, {{2,12},{3,15}}) - 12.0) < 1e-6); cases++;

    // 12. Job Sequencing (5)
    assert(jobSequencing({{2,100},{1,19},{2,27},{1,25},{3,15}}) == 142); cases++;
    assert(jobSequencing({{1,10},{1,50},{1,20}}) == 50); cases++;
    assert(jobSequencing({{3,45}}) == 45); cases++;
    assert(jobSequencing({{3,10},{3,20},{3,30}}) == 60); cases++;
    assert(jobSequencing({{1,0},{2,0}}) == 0); cases++;

    // 13. Huffman Coding (5)
    assert(huffmanWeightedPathLength({5, 9, 12, 13, 16, 45}) == 224); cases++;
    assert(huffmanWeightedPathLength({10, 10, 10, 10}) == 80); cases++;
    assert(huffmanWeightedPathLength({42}) == 42); cases++;
    assert(huffmanWeightedPathLength({5, 9}) == 14); cases++;
    assert(huffmanWeightedPathLength({1, 2, 4, 8}) == 25); cases++;

    // 14. Jump Game (5)
    assert(jumpGameCanReach({2, 3, 1, 1, 4})); cases++;
    assert(!jumpGameCanReach({3, 2, 1, 0, 4})); cases++;
    assert(jumpGameCanReach({0})); cases++;
    assert(!jumpGameCanReach({0, 2, 3})); cases++;
    assert(jumpGameCanReach({5, 0, 0, 0, 0})); cases++;

    // 15. Minimum Platforms (5)
    assert(minimumPlatforms({900,940,950,1100,1500,1800}, {910,1200,1120,1130,1900,2000}) == 3); cases++;
    assert(minimumPlatforms({900,1000,1100}, {930,1030,1130}) == 1); cases++;
    assert(minimumPlatforms({900,910,920}, {1200,1200,1200}) == 3); cases++;
    assert(minimumPlatforms({900}, {930}) == 1); cases++;
    assert(minimumPlatforms({900,900}, {900,910}) == 2); cases++;

    // 16. Fibonacci DP (5)
    assert(fibonacciDp(0) == 0); cases++;
    assert(fibonacciDp(1) == 1); cases++;
    assert(fibonacciDp(10) == 55); cases++;
    assert(fibonacciDp(20) == 6765); cases++;
    assert(fibonacciDp(30) == 832040); cases++;

    // 17. 0/1 Knapsack (5)
    assert(zeroOneKnapsack(7, {1,3,4,5}, {1,4,5,7}) == 9); cases++;
    assert(zeroOneKnapsack(0, {1,3,4,5}, {1,4,5,7}) == 0); cases++;
    assert(zeroOneKnapsack(5, {10,12}, {50,60}) == 0); cases++;
    assert(zeroOneKnapsack(10, {10}, {50}) == 50); cases++;
    assert(zeroOneKnapsack(8, {3,4,5}, {30,50,60}) == 90); cases++;

    // 18. LCS (5)
    assert(longestCommonSubsequence("ABCBDAB", "BDCABA") == 4); cases++;
    assert(longestCommonSubsequence("ALGO", "ALGO") == 4); cases++;
    assert(longestCommonSubsequence("ABC", "XYZ") == 0); cases++;
    assert(longestCommonSubsequence("", "ABC") == 0); cases++;
    assert(longestCommonSubsequence("HORSE", "ROS") == 2); cases++;

    // 19. LIS (5)
    assert(longestIncreasingSubsequence({10,9,2,5,3,7,101,18}) == 4); cases++;
    assert(longestIncreasingSubsequence({1,2,3,4,5}) == 5); cases++;
    assert(longestIncreasingSubsequence({5,4,3,2,1}) == 1); cases++;
    assert(longestIncreasingSubsequence({7,7,7,7}) == 1); cases++;
    assert(longestIncreasingSubsequence({42}) == 1); cases++;

    // 20. Edit Distance (5)
    assert(editDistance("HORSE", "ROS") == 3); cases++;
    assert(editDistance("INTENTION", "EXECUTION") == 5); cases++;
    assert(editDistance("SAME", "SAME") == 0); cases++;
    assert(editDistance("", "ABC") == 3); cases++;
    assert(editDistance("A", "B") == 1); cases++;

    // 21. Coin Change Min (5)
    assert(coinChangeMinimum({1,2,5}, 11) == 3); cases++;
    assert(coinChangeMinimum({2}, 3) == -1); cases++;
    assert(coinChangeMinimum({1,2,5}, 0) == 0); cases++;
    assert(coinChangeMinimum({1,3,4}, 6) == 2); cases++;
    assert(coinChangeMinimum({5}, 15) == 3); cases++;

    // 22. Coin Change Count (5)
    assert(coinChangeCountWays({1,2,5}, 5) == 4); cases++;
    assert(coinChangeCountWays({1,2,5}, 0) == 1); cases++;
    assert(coinChangeCountWays({2}, 3) == 0); cases++;
    assert(coinChangeCountWays({1,2,3}, 4) == 4); cases++;
    assert(coinChangeCountWays({2,5,3,6}, 10) == 5); cases++;

    // 23. Matrix Chain Multiplication (5)
    assert(matrixChainMultiplication({10,30,5,60}) == 4500); cases++;
    assert(matrixChainMultiplication({40,20,30,10,30}) == 26000); cases++;
    assert(matrixChainMultiplication({10,20}) == 0); cases++;
    assert(matrixChainMultiplication({10,20,30}) == 6000); cases++;
    assert(matrixChainMultiplication({2000,3000,4000}) == 24000000000LL); cases++;

    // 24. Rod Cutting (5)
    assert(rodCutting(4, {1,5,8,9}) == 10); cases++;
    assert(rodCutting(8, {1,5,8,9,10,17,17,20}) == 22); cases++;
    assert(rodCutting(0, {1,5,8,9}) == 0); cases++;
    assert(rodCutting(1, {5}) == 5); cases++;
    assert(rodCutting(3, {2,3,4}) == 6); cases++;

    // 25. Subset Sum (5)
    assert(subsetSum({3,34,4,12,5,2}, 9)); cases++;
    assert(!subsetSum({3,34,4,12,5,2}, 30)); cases++;
    assert(subsetSum({3,34,4,12,5,2}, 0)); cases++;
    assert(subsetSum({0,0,5,5}, 10)); cases++;
    assert(!subsetSum({0,0,5}, 3)); cases++;

    std::cout << "ADVANCED_CPP_EDUCATIONAL_FIXTURES_PASS cases=" << cases << std::endl;
    return 0;
}
""".strip() + "\n"


def py_code(educational=False):
    if educational:
        header = """import os, sys
sys.path.insert(0, os.path.join(os.getcwd(), "implementations", "python"))
from fibonacci_recursion import fibonacci_recursion
from tower_of_hanoi import tower_of_hanoi
from recursive_subsets import recursive_subsets
from n_queens import solve_n_queens as n_queens
from sudoku_solver import solve_sudoku as sudoku_solver
from rat_in_a_maze import rat_in_a_maze
from permutations import unique_permutations as permutations
from combination_sum import combination_sum
from word_search import word_search
from activity_selection import activity_selection
from fractional_knapsack import fractional_knapsack
from job_sequencing import job_sequencing
from huffman_coding import huffman_weighted_path_length as huffman_coding
from jump_game import jump_game_can_reach as jump_game
from minimum_platforms import minimum_platforms
from fibonacci_dp import fibonacci_dp
from zero_one_knapsack import zero_one_knapsack
from longest_common_subsequence import longest_common_subsequence
from longest_increasing_subsequence import longest_increasing_subsequence
from edit_distance import edit_distance
from coin_change_minimum import coin_change_minimum
from coin_change_count import coin_change_count_ways as coin_change_count
from matrix_chain_multiplication import matrix_chain_multiplication
from rod_cutting import rod_cutting
from subset_sum import subset_sum
TAG = "ADVANCED_PY_EDUCATIONAL_FIXTURES_PASS"
"""
    else:
        header = """import os, sys
sys.path.insert(0, os.path.join(os.getcwd(), "libraries", "python"))
from algolens.advanced import (
    fibonacci_recursion, tower_of_hanoi, recursive_subsets, n_queens, sudoku_solver,
    rat_in_a_maze, permutations, combination_sum, word_search, activity_selection,
    fractional_knapsack, job_sequencing, huffman_coding, jump_game, minimum_platforms,
    fibonacci_dp, zero_one_knapsack, longest_common_subsequence, longest_increasing_subsequence,
    edit_distance, coin_change_minimum, coin_change_count, matrix_chain_multiplication,
    rod_cutting, subset_sum,
)
TAG = "ADVANCED_PY_LIB_FIXTURES_PASS"
"""
    return header + """
def verify_hanoi(disks, moves):
    pegs = {"A": list(range(disks, 0, -1)), "B": [], "C": []}
    for a, b in moves:
        assert a != b and pegs[a], f"Illegal move {(a, b)}"
        d = pegs[a].pop()
        assert not pegs[b] or pegs[b][-1] > d, f"Larger on smaller {(a, b)}"
        pegs[b].append(d)
    assert pegs["A"] == [] and pegs["B"] == [] and pegs["C"] == list(range(disks, 0, -1))
    return True

def verify_sudoku(board, clues):
    for r in range(9):
        row_vals = set()
        col_vals = set()
        for c in range(9):
            v = board[r][c]
            assert 1 <= v <= 9
            if clues[r][c] != 0:
                assert v == clues[r][c]
            assert v not in row_vals and board[c][r] not in col_vals
            row_vals.add(v); col_vals.add(board[c][r])
    return True

def verify_nqueens(n, q):
    assert len(q) == n
    for i in range(n):
        for j in range(i + 1, n):
            assert q[i] != q[j] and abs(q[i] - q[j]) != j - i
    return True

def expect_error(fn):
    try:
        fn()
    except ValueError:
        return True
    raise AssertionError("Expected ValueError")

cases = 0

# 1. Fibonacci Recursion (5)
assert fibonacci_recursion(0) == 0; cases += 1
assert fibonacci_recursion(1) == 1; cases += 1
assert fibonacci_recursion(7) == 13; cases += 1
assert fibonacci_recursion(10) == 55; cases += 1
assert expect_error(lambda: fibonacci_recursion(-1)); cases += 1

# 2. Tower of Hanoi (5)
assert len(tower_of_hanoi(1)) == 1 and verify_hanoi(1, tower_of_hanoi(1)); cases += 1
assert len(tower_of_hanoi(3)) == 7 and verify_hanoi(3, tower_of_hanoi(3)); cases += 1
assert len(tower_of_hanoi(4)) == 15 and verify_hanoi(4, tower_of_hanoi(4)); cases += 1
assert expect_error(lambda: tower_of_hanoi(0)); cases += 1
assert expect_error(lambda: tower_of_hanoi(-1)); cases += 1

# 3. Recursive Subsets (5)
assert len(recursive_subsets([])) == 1; cases += 1
assert len(recursive_subsets([9])) == 2; cases += 1
assert len(recursive_subsets([1, 2, 3])) == 8; cases += 1
assert len(recursive_subsets([1, 2, 3, 4])) == 16; cases += 1
assert len(recursive_subsets([1, 2, 2])) == 8; cases += 1

# 4. N-Queens (5)
assert len(n_queens(1)) == 1 and verify_nqueens(1, n_queens(1)[0]); cases += 1
assert n_queens(2) == []; cases += 1
assert n_queens(3) == []; cases += 1
assert len(n_queens(4)) == 2 and verify_nqueens(4, n_queens(4)[0]); cases += 1
assert len(n_queens(5)) == 10 and verify_nqueens(5, n_queens(5)[0]); cases += 1

# 5. Sudoku Solver (5)
clues1 = [
    [5,3,0,0,7,0,0,0,0],[6,0,0,1,9,5,0,0,0],[0,9,8,0,0,0,0,6,0],
    [8,0,0,0,6,0,0,0,3],[4,0,0,8,0,3,0,0,1],[7,0,0,0,2,0,0,0,6],
    [0,6,0,0,0,0,2,8,0],[0,0,0,4,1,9,0,0,5],[0,0,0,0,8,0,0,7,9],
]
sdk1 = [r[:] for r in clues1]
assert sudoku_solver(sdk1) is True and verify_sudoku(sdk1, clues1); cases += 1
sdk_solved = [r[:] for r in sdk1]
assert sudoku_solver(sdk_solved) is True and sdk_solved == sdk1; cases += 1
clues2 = [
    [0,0,0,2,6,0,7,0,1],[6,8,0,0,7,0,0,9,0],[1,9,0,0,0,4,5,0,0],
    [8,2,0,1,0,0,0,4,0],[0,0,4,6,0,2,9,0,0],[0,5,0,0,0,3,0,2,8],
    [0,0,9,3,0,0,0,7,4],[0,4,0,0,5,0,0,3,6],[7,0,3,0,1,8,0,0,0],
]
sdk2 = [r[:] for r in clues2]
assert sudoku_solver(sdk2) is True and verify_sudoku(sdk2, clues2); cases += 1
sdk_bad = [r[:] for r in clues1]; sdk_bad[0][2] = 5
if TAG == "ADVANCED_PY_LIB_FIXTURES_PASS":
    assert expect_error(lambda: sudoku_solver(sdk_bad)); cases += 1
else:
    assert sudoku_solver(sdk_bad) is False; cases += 1
sdk_bad_val = [r[:] for r in clues1]; sdk_bad_val[0][2] = 10
if TAG == "ADVANCED_PY_LIB_FIXTURES_PASS":
    assert expect_error(lambda: sudoku_solver(sdk_bad_val)); cases += 1
else:
    assert sudoku_solver(sdk_bad_val) is False; cases += 1

# 6. Rat in a Maze (5)
assert len(rat_in_a_maze([[1,0,0,0],[1,1,0,1],[0,1,0,0],[1,1,1,1]])) == 7; cases += 1
assert rat_in_a_maze([[0,1],[1,1]]) == []; cases += 1
assert rat_in_a_maze([[1,1],[1,0]]) == []; cases += 1
assert rat_in_a_maze([[1,1,0],[0,0,0],[1,1,1]]) == []; cases += 1
assert len(rat_in_a_maze([[1]])) == 1; cases += 1

# 7. Permutations (5)
assert len(permutations([1, 1, 2])) == 3; cases += 1
assert len(permutations([1, 1, 1])) == 1; cases += 1
assert len(permutations([1, 2, 3])) == 6; cases += 1
assert len(permutations([7])) == 1; cases += 1
assert len(permutations([1, 2, 2, 3])) == 12; cases += 1

# 8. Combination Sum (5)
assert len(combination_sum([2, 3, 6, 7], 7)) == 2; cases += 1
assert len(combination_sum([2, 3, 5], 8)) == 3; cases += 1
assert combination_sum([2], 1) == []; cases += 1
assert len(combination_sum([2, 2, 3], 5)) == 1; cases += 1
assert expect_error(lambda: combination_sum([2, 0], 4)); cases += 1

# 9. Word Search (5)
grid = [["A","B","C","E"],["S","F","C","S"],["A","D","E","E"]]
assert word_search(grid, "ABCCED") is True; cases += 1
assert word_search(grid, "SEE") is True; cases += 1
assert word_search(grid, "ABCB") is False; cases += 1
assert word_search([["A"]], "A") is True; cases += 1
assert word_search([["A"]], "B") is False; cases += 1

# 10. Activity Selection (5)
act_count = lambda xs: len(activity_selection(xs))
assert act_count([(1,2),(3,4),(0,6),(5,7),(8,9),(5,9)]) == 4; cases += 1
assert act_count([(5,8),(1,2),(3,4)]) == 3; cases += 1
assert act_count([(1,10),(2,10),(3,10)]) == 1; cases += 1
assert act_count([(4,7)]) == 1; cases += 1
assert act_count([(1,2),(2,3),(3,4)]) == 3; cases += 1

# 11. Fractional Knapsack (5)
assert abs(fractional_knapsack(10, [(2,12),(3,15),(5,25),(4,16)]) - 52.0) < 1e-6; cases += 1
assert abs(fractional_knapsack(0, [(2,12),(3,15)]) - 0.0) < 1e-6; cases += 1
assert abs(fractional_knapsack(5, [(10,60)]) - 30.0) < 1e-6; cases += 1
assert abs(fractional_knapsack(20, [(2,12),(3,15),(5,25),(4,16)]) - 68.0) < 1e-6; cases += 1
assert abs(fractional_knapsack(2, [(2,12),(3,15)]) - 12.0) < 1e-6; cases += 1

# 12. Job Sequencing (5)
assert job_sequencing([(2,100),(1,19),(2,27),(1,25),(3,15)])[0] == 142; cases += 1
assert job_sequencing([(1,10),(1,50),(1,20)])[0] == 50; cases += 1
assert job_sequencing([(3,45)])[0] == 45; cases += 1
assert job_sequencing([(3,10),(3,20),(3,30)])[0] == 60; cases += 1
assert job_sequencing([(1,0),(2,0)])[0] == 0; cases += 1

# 13. Huffman Coding (5)
assert huffman_coding([5, 9, 12, 13, 16, 45]) == 224; cases += 1
assert huffman_coding([10, 10, 10, 10]) == 80; cases += 1
assert huffman_coding([42]) == 42; cases += 1
assert huffman_coding([5, 9]) == 14; cases += 1
assert huffman_coding([1, 2, 4, 8]) == 25; cases += 1

# 14. Jump Game (5)
assert jump_game([2, 3, 1, 1, 4]) is True; cases += 1
assert jump_game([3, 2, 1, 0, 4]) is False; cases += 1
assert jump_game([0]) is True; cases += 1
assert jump_game([0, 2, 3]) is False; cases += 1
assert jump_game([5, 0, 0, 0, 0]) is True; cases += 1

# 15. Minimum Platforms (5)
assert minimum_platforms([900,940,950,1100,1500,1800], [910,1200,1120,1130,1900,2000]) == 3; cases += 1
assert minimum_platforms([900,1000,1100], [930,1030,1130]) == 1; cases += 1
assert minimum_platforms([900,910,920], [1200,1200,1200]) == 3; cases += 1
assert minimum_platforms([900], [930]) == 1; cases += 1
assert minimum_platforms([900,900], [900,910]) == 2; cases += 1

# 16. Fibonacci DP (5)
assert fibonacci_dp(0) == 0; cases += 1
assert fibonacci_dp(1) == 1; cases += 1
assert fibonacci_dp(10) == 55; cases += 1
assert fibonacci_dp(20) == 6765; cases += 1
assert fibonacci_dp(30) == 832040; cases += 1

# 17. 0/1 Knapsack (5)
assert zero_one_knapsack(7, [1,3,4,5], [1,4,5,7]) == 9; cases += 1
assert zero_one_knapsack(0, [1,3,4,5], [1,4,5,7]) == 0; cases += 1
assert zero_one_knapsack(5, [10,12], [50,60]) == 0; cases += 1
assert zero_one_knapsack(10, [10], [50]) == 50; cases += 1
assert zero_one_knapsack(8, [3,4,5], [30,50,60]) == 90; cases += 1

# 18. LCS (5)
assert longest_common_subsequence("ABCBDAB", "BDCABA") == 4; cases += 1
assert longest_common_subsequence("ALGO", "ALGO") == 4; cases += 1
assert longest_common_subsequence("ABC", "XYZ") == 0; cases += 1
assert longest_common_subsequence("", "ABC") == 0; cases += 1
assert longest_common_subsequence("HORSE", "ROS") == 2; cases += 1

# 19. LIS (5)
assert longest_increasing_subsequence([10,9,2,5,3,7,101,18]) == 4; cases += 1
assert longest_increasing_subsequence([1,2,3,4,5]) == 5; cases += 1
assert longest_increasing_subsequence([5,4,3,2,1]) == 1; cases += 1
assert longest_increasing_subsequence([7,7,7,7]) == 1; cases += 1
assert longest_increasing_subsequence([42]) == 1; cases += 1

# 20. Edit Distance (5)
assert edit_distance("HORSE", "ROS") == 3; cases += 1
assert edit_distance("INTENTION", "EXECUTION") == 5; cases += 1
assert edit_distance("SAME", "SAME") == 0; cases += 1
assert edit_distance("", "ABC") == 3; cases += 1
assert edit_distance("A", "B") == 1; cases += 1

# 21. Coin Change Min (5)
assert coin_change_minimum([1,2,5], 11) == 3; cases += 1
assert coin_change_minimum([2], 3) == -1; cases += 1
assert coin_change_minimum([1,2,5], 0) == 0; cases += 1
assert coin_change_minimum([1,3,4], 6) == 2; cases += 1
assert coin_change_minimum([5], 15) == 3; cases += 1

# 22. Coin Change Count (5)
assert coin_change_count([1,2,5], 5) == 4; cases += 1
assert coin_change_count([1,2,5], 0) == 1; cases += 1
assert coin_change_count([2], 3) == 0; cases += 1
assert coin_change_count([1,2,3], 4) == 4; cases += 1
assert coin_change_count([2,5,3,6], 10) == 5; cases += 1

# 23. Matrix Chain Multiplication (5)
assert matrix_chain_multiplication([10,30,5,60]) == 4500; cases += 1
assert matrix_chain_multiplication([40,20,30,10,30]) == 26000; cases += 1
assert matrix_chain_multiplication([10,20]) == 0; cases += 1
assert matrix_chain_multiplication([10,20,30]) == 6000; cases += 1
assert matrix_chain_multiplication([2000,3000,4000]) == 24000000000; cases += 1

# 24. Rod Cutting (5)
assert rod_cutting(4, [1,5,8,9]) == 10; cases += 1
assert rod_cutting(8, [1,5,8,9,10,17,17,20]) == 22; cases += 1
assert rod_cutting(0, [1,5,8,9]) == 0; cases += 1
assert rod_cutting(1, [5]) == 5; cases += 1
assert rod_cutting(3, [2,3,4]) == 6; cases += 1

# 25. Subset Sum (5)
assert subset_sum([3,34,4,12,5,2], 9) is True; cases += 1
assert subset_sum([3,34,4,12,5,2], 30) is False; cases += 1
assert subset_sum([3,34,4,12,5,2], 0) is True; cases += 1
assert subset_sum([0,0,5,5], 10) is True; cases += 1
assert subset_sum([0,0,5], 3) is False; cases += 1

print(f"{TAG} cases={cases}")
"""


def js_code(educational=True):
    root = os.getcwd().replace("\\", "/")
    return f"""
import assert from 'node:assert/strict';
import {{ pathToFileURL }} from 'node:url';

const base = pathToFileURL('{root}/implementations/javascript').href + '/';
const load = (f) => import(base + f);

const {{ fibonacciRecursion }} = await load('fibonacci_recursion.js');
const {{ towerOfHanoi }} = await load('tower_of_hanoi.js');
const {{ recursiveSubsets }} = await load('recursive_subsets.js');
const {{ solveNQueens }} = await load('n_queens.js');
const {{ solveSudoku }} = await load('sudoku_solver.js');
const {{ ratInAMaze }} = await load('rat_in_a_maze.js');
const {{ uniquePermutations }} = await load('permutations.js');
const {{ combinationSum }} = await load('combination_sum.js');
const {{ wordSearch }} = await load('word_search.js');
const {{ activitySelection }} = await load('activity_selection.js');
const {{ fractionalKnapsack }} = await load('fractional_knapsack.js');
const {{ jobSequencing }} = await load('job_sequencing.js');
const {{ huffmanWeightedPathLength }} = await load('huffman_coding.js');
const {{ jumpGameCanReach: jumpGame }} = await load('jump_game.js');
const {{ minimumPlatforms }} = await load('minimum_platforms.js');
const {{ fibonacciDp }} = await load('fibonacci_dp.js');
const {{ zeroOneKnapsack }} = await load('zero_one_knapsack.js');
const {{ longestCommonSubsequence }} = await load('longest_common_subsequence.js');
const {{ longestIncreasingSubsequence }} = await load('longest_increasing_subsequence.js');
const {{ editDistance }} = await load('edit_distance.js');
const {{ coinChangeMinimum }} = await load('coin_change_minimum.js');
const {{ coinChangeCountWays: coinChangeCount }} = await load('coin_change_count.js');
const {{ matrixChainMultiplication }} = await load('matrix_chain_multiplication.js');
const {{ rodCutting }} = await load('rod_cutting.js');
const {{ subsetSum }} = await load('subset_sum.js');

const verifyHanoi = (disks, moves) => {{
  const pegs = {{ A: Array.from({{ length: disks }}, (_, i) => disks - i), B: [], C: [] }};
  for (const [a, b] of moves) {{
    assert.ok(a !== b && pegs[a].length > 0);
    const d = pegs[a].pop();
    assert.ok(pegs[b].length === 0 || pegs[b][pegs[b].length - 1] > d);
    pegs[b].push(d);
  }}
  assert.deepEqual(pegs.A, []);
  assert.deepEqual(pegs.B, []);
  assert.equal(pegs.C.length, disks);
  return true;
}};

const verifySudoku = (b, clues) => {{
  for (let r = 0; r < 9; r++) {{
    const rs = new Set(), cs = new Set();
    for (let c = 0; c < 9; c++) {{
      const v = b[r][c];
      assert.ok(v >= 1 && v <= 9);
      if (clues[r][c] !== 0) assert.equal(v, clues[r][c]);
      assert.ok(!rs.has(v) && !cs.has(b[c][r]));
      rs.add(v); cs.add(b[c][r]);
    }}
  }}
  return true;
}};

const verifyNQueens = (n, q) => {{
  assert.equal(q.length, n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
    assert.ok(q[i] !== q[j] && Math.abs(q[i] - q[j]) !== j - i);
  return true;
}};

let cases = 0;

// 1. Fibonacci Recursion (5)
assert.equal(fibonacciRecursion(0), 0); cases++;
assert.equal(fibonacciRecursion(1), 1); cases++;
assert.equal(fibonacciRecursion(7), 13); cases++;
assert.equal(fibonacciRecursion(10), 55); cases++;
assert.throws(() => fibonacciRecursion(-1)); cases++;

// 2. Tower of Hanoi (5)
assert.ok(towerOfHanoi(1).length === 1 && verifyHanoi(1, towerOfHanoi(1))); cases++;
assert.ok(towerOfHanoi(3).length === 7 && verifyHanoi(3, towerOfHanoi(3))); cases++;
assert.ok(towerOfHanoi(4).length === 15 && verifyHanoi(4, towerOfHanoi(4))); cases++;
assert.throws(() => towerOfHanoi(0)); cases++;
assert.throws(() => towerOfHanoi(-1)); cases++;

// 3. Recursive Subsets (5)
assert.equal(recursiveSubsets([]).length, 1); cases++;
assert.equal(recursiveSubsets([9]).length, 2); cases++;
assert.equal(recursiveSubsets([1, 2, 3]).length, 8); cases++;
assert.equal(recursiveSubsets([1, 2, 3, 4]).length, 16); cases++;
assert.equal(recursiveSubsets([1, 2, 2]).length, 8); cases++;

// 4. N-Queens (5)
assert.ok(solveNQueens(1).length === 1 && verifyNQueens(1, solveNQueens(1)[0])); cases++;
assert.equal(solveNQueens(2).length, 0); cases++;
assert.equal(solveNQueens(3).length, 0); cases++;
assert.ok(solveNQueens(4).length === 2 && verifyNQueens(4, solveNQueens(4)[0])); cases++;
assert.ok(solveNQueens(5).length === 10 && verifyNQueens(5, solveNQueens(5)[0])); cases++;

// 5. Sudoku Solver (5)
const clues1 = [
  [5,3,0,0,7,0,0,0,0],[6,0,0,1,9,5,0,0,0],[0,9,8,0,0,0,0,6,0],
  [8,0,0,0,6,0,0,0,3],[4,0,0,8,0,3,0,0,1],[7,0,0,0,2,0,0,0,6],
  [0,6,0,0,0,0,2,8,0],[0,0,0,4,1,9,0,0,5],[0,0,0,0,8,0,0,7,9],
];
const sdk1 = clues1.map(r => [...r]);
assert.ok(solveSudoku(sdk1) === true && verifySudoku(sdk1, clues1)); cases++;
const sdkSolved = sdk1.map(r => [...r]);
assert.ok(solveSudoku(sdkSolved) === true);
assert.deepEqual(sdkSolved, sdk1); cases++;
const clues2 = [
  [0,0,0,2,6,0,7,0,1],[6,8,0,0,7,0,0,9,0],[1,9,0,0,0,4,5,0,0],
  [8,2,0,1,0,0,0,4,0],[0,0,4,6,0,2,9,0,0],[0,5,0,0,0,3,0,2,8],
  [0,0,9,3,0,0,0,7,4],[0,4,0,0,5,0,0,3,6],[7,0,3,0,1,8,0,0,0],
];
const sdk2 = clues2.map(r => [...r]);
assert.ok(solveSudoku(sdk2) === true && verifySudoku(sdk2, clues2)); cases++;
const sdkBad = clues1.map(r => [...r]); sdkBad[0][2] = 5;
assert.equal(solveSudoku(sdkBad), false); cases++;
const sdkBadVal = clues1.map(r => [...r]); sdkBadVal[0][2] = 10;
assert.equal(solveSudoku(sdkBadVal), false); cases++;

// 6. Rat in a Maze (5)
assert.equal(ratInAMaze([[1,0,0,0],[1,1,0,1],[0,1,0,0],[1,1,1,1]]).length, 7); cases++;
assert.equal(ratInAMaze([[0,1],[1,1]]).length, 0); cases++;
assert.equal(ratInAMaze([[1,1],[1,0]]).length, 0); cases++;
assert.equal(ratInAMaze([[1,1,0],[0,0,0],[1,1,1]]).length, 0); cases++;
assert.equal(ratInAMaze([[1]]).length, 1); cases++;

// 7. Permutations (5)
assert.equal(uniquePermutations([1, 1, 2]).length, 3); cases++;
assert.equal(uniquePermutations([1, 1, 1]).length, 1); cases++;
assert.equal(uniquePermutations([1, 2, 3]).length, 6); cases++;
assert.equal(uniquePermutations([7]).length, 1); cases++;
assert.equal(uniquePermutations([1, 2, 2, 3]).length, 12); cases++;

// 8. Combination Sum (5)
assert.equal(combinationSum([2, 3, 6, 7], 7).length, 2); cases++;
assert.equal(combinationSum([2, 3, 5], 8).length, 3); cases++;
assert.equal(combinationSum([2], 1).length, 0); cases++;
assert.equal(combinationSum([2, 2, 3], 5).length, 1); cases++;
assert.equal(combinationSum([2, 3], -1).length, 0); cases++;

// 9. Word Search (5)
const grid = [['A','B','C','E'],['S','F','C','S'],['A','D','E','E']];
assert.equal(wordSearch(grid, 'ABCCED'), true); cases++;
assert.equal(wordSearch(grid, 'SEE'), true); cases++;
assert.equal(wordSearch(grid, 'ABCB'), false); cases++;
assert.equal(wordSearch([['A']], 'A'), true); cases++;
assert.equal(wordSearch([['A']], 'B'), false); cases++;

// 10. Activity Selection (5)
assert.equal(activitySelection([[1,2],[3,4],[0,6],[5,7],[8,9],[5,9]]).length, 4); cases++;
assert.equal(activitySelection([[5,8],[1,2],[3,4]]).length, 3); cases++;
assert.equal(activitySelection([[1,10],[2,10],[3,10]]).length, 1); cases++;
assert.equal(activitySelection([[4,7]]).length, 1); cases++;
assert.equal(activitySelection([[1,2],[2,3],[3,4]]).length, 3); cases++;

// 11. Fractional Knapsack (5)
assert.ok(Math.abs(fractionalKnapsack(10, [[2,12],[3,15],[5,25],[4,16]]) - 52.0) < 1e-6); cases++;
assert.ok(Math.abs(fractionalKnapsack(0, [[2,12],[3,15]]) - 0.0) < 1e-6); cases++;
assert.ok(Math.abs(fractionalKnapsack(5, [[10,60]]) - 30.0) < 1e-6); cases++;
assert.ok(Math.abs(fractionalKnapsack(20, [[2,12],[3,15],[5,25],[4,16]]) - 68.0) < 1e-6); cases++;
assert.ok(Math.abs(fractionalKnapsack(2, [[2,12],[3,15]]) - 12.0) < 1e-6); cases++;

// 12. Job Sequencing (5)
assert.equal(jobSequencing([[2,100],[1,19],[2,27],[1,25],[3,15]]).totalProfit, 142); cases++;
assert.equal(jobSequencing([[1,10],[1,50],[1,20]]).totalProfit, 50); cases++;
assert.equal(jobSequencing([[3,45]]).totalProfit, 45); cases++;
assert.equal(jobSequencing([[3,10],[3,20],[3,30]]).totalProfit, 60); cases++;
assert.equal(jobSequencing([[1,0],[2,0]]).totalProfit, 0); cases++;

// 13. Huffman Coding (5)
assert.equal(huffmanWeightedPathLength([5, 9, 12, 13, 16, 45]), 224); cases++;
assert.equal(huffmanWeightedPathLength([10, 10, 10, 10]), 80); cases++;
assert.equal(huffmanWeightedPathLength([42]), 42); cases++;
assert.equal(huffmanWeightedPathLength([5, 9]), 14); cases++;
assert.equal(huffmanWeightedPathLength([1, 2, 4, 8]), 25); cases++;

// 14. Jump Game (5)
assert.equal(jumpGame([2, 3, 1, 1, 4]), true); cases++;
assert.equal(jumpGame([3, 2, 1, 0, 4]), false); cases++;
assert.equal(jumpGame([0]), true); cases++;
assert.equal(jumpGame([0, 2, 3]), false); cases++;
assert.equal(jumpGame([5, 0, 0, 0, 0]), true); cases++;

// 15. Minimum Platforms (5)
assert.equal(minimumPlatforms([900,940,950,1100,1500,1800], [910,1200,1120,1130,1900,2000]), 3); cases++;
assert.equal(minimumPlatforms([900,1000,1100], [930,1030,1130]), 1); cases++;
assert.equal(minimumPlatforms([900,910,920], [1200,1200,1200]), 3); cases++;
assert.equal(minimumPlatforms([900], [930]), 1); cases++;
assert.equal(minimumPlatforms([900,900], [900,910]), 2); cases++;

// 16. Fibonacci DP (5)
assert.equal(fibonacciDp(0), 0); cases++;
assert.equal(fibonacciDp(1), 1); cases++;
assert.equal(fibonacciDp(10), 55); cases++;
assert.equal(fibonacciDp(20), 6765); cases++;
assert.equal(fibonacciDp(30), 832040); cases++;

// 17. 0/1 Knapsack (5)
assert.equal(zeroOneKnapsack(7, [1,3,4,5], [1,4,5,7]), 9); cases++;
assert.equal(zeroOneKnapsack(0, [1,3,4,5], [1,4,5,7]), 0); cases++;
assert.equal(zeroOneKnapsack(5, [10,12], [50,60]), 0); cases++;
assert.equal(zeroOneKnapsack(10, [10], [50]), 50); cases++;
assert.equal(zeroOneKnapsack(8, [3,4,5], [30,50,60]), 90); cases++;

// 18. LCS (5)
assert.equal(longestCommonSubsequence('ABCBDAB', 'BDCABA'), 4); cases++;
assert.equal(longestCommonSubsequence('ALGO', 'ALGO'), 4); cases++;
assert.equal(longestCommonSubsequence('ABC', 'XYZ'), 0); cases++;
assert.equal(longestCommonSubsequence('', 'ABC'), 0); cases++;
assert.equal(longestCommonSubsequence('HORSE', 'ROS'), 2); cases++;

// 19. LIS (5)
assert.equal(longestIncreasingSubsequence([10,9,2,5,3,7,101,18]), 4); cases++;
assert.equal(longestIncreasingSubsequence([1,2,3,4,5]), 5); cases++;
assert.equal(longestIncreasingSubsequence([5,4,3,2,1]), 1); cases++;
assert.equal(longestIncreasingSubsequence([7,7,7,7]), 1); cases++;
assert.equal(longestIncreasingSubsequence([42]), 1); cases++;

// 20. Edit Distance (5)
assert.equal(editDistance('HORSE', 'ROS'), 3); cases++;
assert.equal(editDistance('INTENTION', 'EXECUTION'), 5); cases++;
assert.equal(editDistance('SAME', 'SAME'), 0); cases++;
assert.equal(editDistance('', 'ABC'), 3); cases++;
assert.equal(editDistance('A', 'B'), 1); cases++;

// 21. Coin Change Min (5)
assert.equal(coinChangeMinimum([1,2,5], 11), 3); cases++;
assert.equal(coinChangeMinimum([2], 3), -1); cases++;
assert.equal(coinChangeMinimum([1,2,5], 0), 0); cases++;
assert.equal(coinChangeMinimum([1,3,4], 6), 2); cases++;
assert.equal(coinChangeMinimum([5], 15), 3); cases++;

// 22. Coin Change Count (5)
assert.equal(coinChangeCount([1,2,5], 5), 4); cases++;
assert.equal(coinChangeCount([1,2,5], 0), 1); cases++;
assert.equal(coinChangeCount([2], 3), 0); cases++;
assert.equal(coinChangeCount([1,2,3], 4), 4); cases++;
assert.equal(coinChangeCount([2,5,3,6], 10), 5); cases++;

// 23. Matrix Chain Multiplication (5)
assert.equal(matrixChainMultiplication([10,30,5,60]), 4500); cases++;
assert.equal(matrixChainMultiplication([40,20,30,10,30]), 26000); cases++;
assert.equal(matrixChainMultiplication([10,20]), 0); cases++;
assert.equal(matrixChainMultiplication([10,20,30]), 6000); cases++;
assert.equal(matrixChainMultiplication([2000,3000,4000]), 24000000000); cases++;

// 24. Rod Cutting (5)
assert.equal(rodCutting(4, [1,5,8,9]), 10); cases++;
assert.equal(rodCutting(8, [1,5,8,9,10,17,17,20]), 22); cases++;
assert.equal(rodCutting(0, [1,5,8,9]), 0); cases++;
assert.equal(rodCutting(1, [5]), 5); cases++;
assert.equal(rodCutting(3, [2,3,4]), 6); cases++;

// 25. Subset Sum (5)
assert.equal(subsetSum([3,34,4,12,5,2], 9), true); cases++;
assert.equal(subsetSum([3,34,4,12,5,2], 30), false); cases++;
assert.equal(subsetSum([3,34,4,12,5,2], 0), true); cases++;
assert.equal(subsetSum([0,0,5,5], 10), true); cases++;
assert.equal(subsetSum([0,0,5], 3), false); cases++;

console.log(`ADVANCED_JS_EDUCATIONAL_FIXTURES_PASS cases=${{cases}}`);
""".strip() + "\n"


def java_code(educational=True):
    if educational:
        header = ""
        prefix = ""
        tag = "ADVANCED_JAVA_EDUCATIONAL_FIXTURES_PASS"
        fib = "FibonacciRecursion.fib"
        hanoi = "TowerOfHanoi.solveHanoi"
        subs = "RecursiveSubsets.subsets"
        nq = "NQueens.solve"
        sud = "SudokuSolver.solve"
        maze = "RatInAMaze.solve"
        perm = "Permutations.uniquePermutations"
        csum = "CombinationSum.solve"
        ws = "WordSearch.exists"
        act = "ActivitySelection.maxActivities"
        fkp = "FractionalKnapsack.maxValue"
        job = "JobSequencing.maxProfit"
        huf = "HuffmanCoding.weightedPathLength"
        jmp = "JumpGame.canReachEnd"
        plat = "MinimumPlatforms.minPlatforms"
        fdp = "FibonacciDp.fib"
        kp01 = "ZeroOneKnapsack.maxValue"
        lcs = "LongestCommonSubsequence.lcsLength"
        lis = "LongestIncreasingSubsequence.lisLength"
        ed = "EditDistance.minDistance"
        cmin = "CoinChangeMinimum.minCoins"
        ccnt = "CoinChangeCount.countWays"
        mcm = "MatrixChainMultiplication.minCost"
        rod = "RodCutting.maxRevenue"
        ssum = "SubsetSum.canPartitionSum"
    else:
        header = "import org.algolens.advanced.AdvancedAlgorithms;\n"
        prefix = "AdvancedAlgorithms."
        tag = "ADVANCED_JAVA_LIB_FIXTURES_PASS"
        fib = prefix + "fibonacciRecursion"
        hanoi = prefix + "towerOfHanoi"
        subs = prefix + "recursiveSubsets"
        nq = prefix + "nQueens"
        sud = prefix + "sudokuSolver"
        maze = prefix + "ratInAMaze"
        perm = prefix + "permutations"
        csum = prefix + "combinationSum"
        ws = prefix + "wordSearch"
        act = prefix + "activitySelection"
        fkp = prefix + "fractionalKnapsack"
        job = prefix + "jobSequencing"
        huf = prefix + "huffmanCoding"
        jmp = prefix + "jumpGame"
        plat = prefix + "minimumPlatforms"
        fdp = prefix + "fibonacciDp"
        kp01 = prefix + "zeroOneKnapsack"
        lcs = prefix + "longestCommonSubsequence"
        lis = prefix + "longestIncreasingSubsequence"
        ed = prefix + "editDistance"
        cmin = prefix + "coinChangeMinimum"
        ccnt = prefix + "coinChangeCount"
        mcm = prefix + "matrixChainMultiplication"
        rod = prefix + "rodCutting"
        ssum = prefix + "subsetSum"

    return f"""
{header}import java.util.*;

public class AdvancedFixtures {{
    private static void check(boolean cond, String msg) {{
        if (!cond) throw new AssertionError(msg);
    }}

    private static boolean verifyHanoi(int disks, List<String> moves) {{
        Deque<Integer> a = new ArrayDeque<>(), b = new ArrayDeque<>(), c = new ArrayDeque<>();
        for (int d = disks; d >= 1; d--) a.push(d);
        for (String mv : moves) {{
            String[] parts = mv.split("->");
            Deque<Integer> src = parts[0].equals("A") ? a : (parts[0].equals("B") ? b : c);
            Deque<Integer> dst = parts[1].equals("A") ? a : (parts[1].equals("B") ? b : c);
            if (src == dst || src.isEmpty()) return false;
            int d = src.pop();
            if (!dst.isEmpty() && dst.peek() < d) return false;
            dst.push(d);
        }}
        return a.isEmpty() && b.isEmpty() && c.size() == disks;
    }}

    private static boolean verifySudoku(int[][] b, int[][] clues) {{
        for (int r = 0; r < 9; r++) {{
            Set<Integer> rs = new HashSet<>(), cs = new HashSet<>();
            for (int c = 0; c < 9; c++) {{
                int v = b[r][c];
                if (v < 1 || v > 9) return false;
                if (clues[r][c] != 0 && v != clues[r][c]) return false;
                if (!rs.add(v) || !cs.add(b[c][r])) return false;
            }}
        }}
        return true;
    }}

    private static boolean verifyNQueens(int n, int[] q) {{
        if (q.length != n) return false;
        for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++)
            if (q[i] == q[j] || Math.abs(q[i] - q[j]) == j - i) return false;
        return true;
    }}

    private static int[][] copyGrid(int[][] g) {{
        int[][] out = new int[g.length][];
        for (int i = 0; i < g.length; i++) out[i] = Arrays.copyOf(g[i], g[i].length);
        return out;
    }}

    public static void main(String[] args) {{
        int cases = 0;

        // 1. Fibonacci Recursion (5)
        check({fib}(0) == 0, "fib0"); cases++;
        check({fib}(1) == 1, "fib1"); cases++;
        check({fib}(7) == 13, "fib7"); cases++;
        check({fib}(10) == 55, "fib10"); cases++;
        boolean threwFib = false; try {{ {fib}(-1); }} catch (IllegalArgumentException e) {{ threwFib = true; }} check(threwFib, "fib-1"); cases++;

        // 2. Tower of Hanoi (5)
        check({hanoi}(1).size() == 1 && verifyHanoi(1, {hanoi}(1)), "h1"); cases++;
        check({hanoi}(3).size() == 7 && verifyHanoi(3, {hanoi}(3)), "h3"); cases++;
        check({hanoi}(4).size() == 15 && verifyHanoi(4, {hanoi}(4)), "h4"); cases++;
        boolean threwH0 = false; try {{ {hanoi}(0); }} catch (IllegalArgumentException e) {{ threwH0 = true; }} check(threwH0, "h0"); cases++;
        boolean threwH21 = false; try {{ {hanoi}(-1); }} catch (IllegalArgumentException e) {{ threwH21 = true; }} check(threwH21, "h-1"); cases++;

        // 3. Recursive Subsets (5)
        check({subs}(new int[]{{}}).size() == 1, "sub0"); cases++;
        check({subs}(new int[]{{9}}).size() == 2, "sub1"); cases++;
        check({subs}(new int[]{{1, 2, 3}}).size() == 8, "sub3"); cases++;
        check({subs}(new int[]{{1, 2, 3, 4}}).size() == 16, "sub4"); cases++;
        check({subs}(new int[]{{1, 2, 2}}).size() == 8, "subdup"); cases++;

        // 4. N-Queens (5)
        check({nq}(1).size() == 1 && verifyNQueens(1, {nq}(1).get(0)), "nq1"); cases++;
        check({nq}(2).isEmpty(), "nq2"); cases++;
        check({nq}(3).isEmpty(), "nq3"); cases++;
        check({nq}(4).size() == 2 && verifyNQueens(4, {nq}(4).get(0)), "nq4"); cases++;
        check({nq}(5).size() == 10 && verifyNQueens(5, {nq}(5).get(0)), "nq5"); cases++;

        // 5. Sudoku Solver (5)
        int[][] clues1 = {{
            {{5,3,0,0,7,0,0,0,0}},{{6,0,0,1,9,5,0,0,0}},{{0,9,8,0,0,0,0,6,0}},
            {{8,0,0,0,6,0,0,0,3}},{{4,0,0,8,0,3,0,0,1}},{{7,0,0,0,2,0,0,0,6}},
            {{0,6,0,0,0,0,2,8,0}},{{0,0,0,4,1,9,0,0,5}},{{0,0,0,0,8,0,0,7,9}}
        }};
        int[][] sdk1 = copyGrid(clues1);
        check({sud}(sdk1) && verifySudoku(sdk1, clues1), "sud1"); cases++;
        int[][] sdkSolved = copyGrid(sdk1);
        check({sud}(sdkSolved) && Arrays.deepEquals(sdkSolved, sdk1), "sud_solved"); cases++;
        int[][] clues2 = {{
            {{0,0,0,2,6,0,7,0,1}},{{6,8,0,0,7,0,0,9,0}},{{1,9,0,0,0,4,5,0,0}},
            {{8,2,0,1,0,0,0,4,0}},{{0,0,4,6,0,2,9,0,0}},{{0,5,0,0,0,3,0,2,8}},
            {{0,0,9,3,0,0,0,7,4}},{{0,4,0,0,5,0,0,3,6}},{{7,0,3,0,1,8,0,0,0}}
        }};
        int[][] sdk2 = copyGrid(clues2);
        check({sud}(sdk2) && verifySudoku(sdk2, clues2), "sud2"); cases++;
        int[][] sdkBad = copyGrid(clues1); sdkBad[0][2] = 5;
        check(!{sud}(sdkBad), "sud_bad"); cases++;
        int[][] sdkBadVal = copyGrid(clues1); sdkBadVal[0][2] = 10;
        check(!{sud}(sdkBadVal), "sud_bad_val"); cases++;

        // 6. Rat in a Maze (5)
        check({maze}(new int[][]{{{{1,0,0,0}},{{1,1,0,1}},{{0,1,0,0}},{{1,1,1,1}}}}).size() == 7, "m1"); cases++;
        check({maze}(new int[][]{{{{0,1}},{{1,1}}}}).isEmpty(), "m2"); cases++;
        check({maze}(new int[][]{{{{1,1}},{{1,0}}}}).isEmpty(), "m3"); cases++;
        check({maze}(new int[][]{{{{1,1,0}},{{0,0,0}},{{1,1,1}}}}).isEmpty(), "m4"); cases++;
        check({maze}(new int[][]{{{{1}}}}).size() == 1, "m5"); cases++;

        // 7. Permutations (5)
        check({perm}(new int[]{{1, 1, 2}}).size() == 3, "p1"); cases++;
        check({perm}(new int[]{{1, 1, 1}}).size() == 1, "p2"); cases++;
        check({perm}(new int[]{{1, 2, 3}}).size() == 6, "p3"); cases++;
        check({perm}(new int[]{{7}}).size() == 1, "p4"); cases++;
        check({perm}(new int[]{{1, 2, 2, 3}}).size() == 12, "p5"); cases++;

        // 8. Combination Sum (5)
        check({csum}(new int[]{{2, 3, 6, 7}}, 7).size() == 2, "cs1"); cases++;
        check({csum}(new int[]{{2, 3, 5}}, 8).size() == 3, "cs2"); cases++;
        check({csum}(new int[]{{2}}, 1).isEmpty(), "cs3"); cases++;
        check({csum}(new int[]{{2, 2, 3}}, 5).size() == 1, "cs4"); cases++;
        check({csum}(new int[]{{2, 3}}, -1).isEmpty(), "cs5"); cases++;

        // 9. Word Search (5)
        char[][] grid = {{{{'A','B','C','E'}},{{'S','F','C','S'}},{{'A','D','E','E'}}}};
        check({ws}(grid, "ABCCED"), "ws1"); cases++;
        check({ws}(grid, "SEE"), "ws2"); cases++;
        check(!{ws}(grid, "ABCB"), "ws3"); cases++;
        check({ws}(new char[][]{{{{'A'}}}}, "A"), "ws4"); cases++;
        check(!{ws}(new char[][]{{{{'A'}}}}, "B"), "ws5"); cases++;

        // 10. Activity Selection (5)
        check({act}(new int[][]{{{{1,2}},{{3,4}},{{0,6}},{{5,7}},{{8,9}},{{5,9}}}}) == 4, "a1"); cases++;
        check({act}(new int[][]{{{{5,8}},{{1,2}},{{3,4}}}}) == 3, "a2"); cases++;
        check({act}(new int[][]{{{{1,10}},{{2,10}},{{3,10}}}}) == 1, "a3"); cases++;
        check({act}(new int[][]{{{{4,7}}}}) == 1, "a4"); cases++;
        check({act}(new int[][]{{{{1,2}},{{2,3}},{{3,4}}}}) == 3, "a5"); cases++;

        // 11. Fractional Knapsack (5)
        check(Math.abs({fkp}(10, new int[][]{{{{2,12}},{{3,15}},{{5,25}},{{4,16}}}}) - 52.0) < 1e-6, "fk1"); cases++;
        check(Math.abs({fkp}(0, new int[][]{{{{2,12}},{{3,15}}}}) - 0.0) < 1e-6, "fk2"); cases++;
        check(Math.abs({fkp}(5, new int[][]{{{{10,60}}}}) - 30.0) < 1e-6, "fk3"); cases++;
        check(Math.abs({fkp}(20, new int[][]{{{{2,12}},{{3,15}},{{5,25}},{{4,16}}}}) - 68.0) < 1e-6, "fk4"); cases++;
        check(Math.abs({fkp}(2, new int[][]{{{{2,12}},{{3,15}}}}) - 12.0) < 1e-6, "fk5"); cases++;

        // 12. Job Sequencing (5)
        check({job}(new int[][]{{{{2,100}},{{1,19}},{{2,27}},{{1,25}},{{3,15}}}}) == 142, "j1"); cases++;
        check({job}(new int[][]{{{{1,10}},{{1,50}},{{1,20}}}}) == 50, "j2"); cases++;
        check({job}(new int[][]{{{{3,45}}}}) == 45, "j3"); cases++;
        check({job}(new int[][]{{{{3,10}},{{3,20}},{{3,30}}}}) == 60, "j4"); cases++;
        check({job}(new int[][]{{{{1,0}},{{2,0}}}}) == 0, "j5"); cases++;

        // 13. Huffman Coding (5)
        check({huf}(new int[]{{5,9,12,13,16,45}}) == 224, "hf1"); cases++;
        check({huf}(new int[]{{10,10,10,10}}) == 80, "hf2"); cases++;
        check({huf}(new int[]{{42}}) == 42, "hf3"); cases++;
        check({huf}(new int[]{{5,9}}) == 14, "hf4"); cases++;
        check({huf}(new int[]{{1,2,4,8}}) == 25, "hf5"); cases++;

        // 14. Jump Game (5)
        check({jmp}(new int[]{{2,3,1,1,4}}), "jg1"); cases++;
        check(!{jmp}(new int[]{{3,2,1,0,4}}), "jg2"); cases++;
        check({jmp}(new int[]{{0}}), "jg3"); cases++;
        check(!{jmp}(new int[]{{0,2,3}}), "jg4"); cases++;
        check({jmp}(new int[]{{5,0,0,0,0}}), "jg5"); cases++;

        // 15. Minimum Platforms (5)
        check({plat}(new int[]{{900,940,950,1100,1500,1800}}, new int[]{{910,1200,1120,1130,1900,2000}}) == 3, "mp1"); cases++;
        check({plat}(new int[]{{900,1000,1100}}, new int[]{{930,1030,1130}}) == 1, "mp2"); cases++;
        check({plat}(new int[]{{900,910,920}}, new int[]{{1200,1200,1200}}) == 3, "mp3"); cases++;
        check({plat}(new int[]{{900}}, new int[]{{930}}) == 1, "mp4"); cases++;
        check({plat}(new int[]{{900,900}}, new int[]{{900,910}}) == 2, "mp5"); cases++;

        // 16. Fibonacci DP (5)
        check({fdp}(0) == 0, "fdp0"); cases++;
        check({fdp}(1) == 1, "fdp1"); cases++;
        check({fdp}(10) == 55, "fdp10"); cases++;
        check({fdp}(20) == 6765, "fdp20"); cases++;
        check({fdp}(30) == 832040, "fdp30"); cases++;

        // 17. 0/1 Knapsack (5)
        check({kp01}(7, new int[]{{1,3,4,5}}, new int[]{{1,4,5,7}}) == 9, "kp1"); cases++;
        check({kp01}(0, new int[]{{1,3,4,5}}, new int[]{{1,4,5,7}}) == 0, "kp2"); cases++;
        check({kp01}(5, new int[]{{10,12}}, new int[]{{50,60}}) == 0, "kp3"); cases++;
        check({kp01}(10, new int[]{{10}}, new int[]{{50}}) == 50, "kp4"); cases++;
        check({kp01}(8, new int[]{{3,4,5}}, new int[]{{30,50,60}}) == 90, "kp5"); cases++;

        // 18. LCS (5)
        check({lcs}("ABCBDAB", "BDCABA") == 4, "lcs1"); cases++;
        check({lcs}("ALGO", "ALGO") == 4, "lcs2"); cases++;
        check({lcs}("ABC", "XYZ") == 0, "lcs3"); cases++;
        check({lcs}("", "ABC") == 0, "lcs4"); cases++;
        check({lcs}("HORSE", "ROS") == 2, "lcs5"); cases++;

        // 19. LIS (5)
        check({lis}(new int[]{{10,9,2,5,3,7,101,18}}) == 4, "lis1"); cases++;
        check({lis}(new int[]{{1,2,3,4,5}}) == 5, "lis2"); cases++;
        check({lis}(new int[]{{5,4,3,2,1}}) == 1, "lis3"); cases++;
        check({lis}(new int[]{{7,7,7,7}}) == 1, "lis4"); cases++;
        check({lis}(new int[]{{42}}) == 1, "lis5"); cases++;

        // 20. Edit Distance (5)
        check({ed}("HORSE", "ROS") == 3, "ed1"); cases++;
        check({ed}("INTENTION", "EXECUTION") == 5, "ed2"); cases++;
        check({ed}("SAME", "SAME") == 0, "ed3"); cases++;
        check({ed}("", "ABC") == 3, "ed4"); cases++;
        check({ed}("A", "B") == 1, "ed5"); cases++;

        // 21. Coin Change Min (5)
        check({cmin}(new int[]{{1,2,5}}, 11) == 3, "cm1"); cases++;
        check({cmin}(new int[]{{2}}, 3) == -1, "cm2"); cases++;
        check({cmin}(new int[]{{1,2,5}}, 0) == 0, "cm3"); cases++;
        check({cmin}(new int[]{{1,3,4}}, 6) == 2, "cm4"); cases++;
        check({cmin}(new int[]{{5}}, 15) == 3, "cm5"); cases++;

        // 22. Coin Change Count (5)
        check({ccnt}(new int[]{{1,2,5}}, 5) == 4, "cc1"); cases++;
        check({ccnt}(new int[]{{1,2,5}}, 0) == 1, "cc2"); cases++;
        check({ccnt}(new int[]{{2}}, 3) == 0, "cc3"); cases++;
        check({ccnt}(new int[]{{1,2,3}}, 4) == 4, "cc4"); cases++;
        check({ccnt}(new int[]{{2,5,3,6}}, 10) == 5, "cc5"); cases++;

        // 23. Matrix Chain Multiplication (5)
        check({mcm}(new int[]{{10,30,5,60}}) == 4500L, "m1"); cases++;
        check({mcm}(new int[]{{40,20,30,10,30}}) == 26000L, "m2"); cases++;
        check({mcm}(new int[]{{10,20}}) == 0L, "m3"); cases++;
        check({mcm}(new int[]{{10,20,30}}) == 6000L, "m4"); cases++;
        check({mcm}(new int[]{{2000,3000,4000}}) == 24000000000L, "m5"); cases++;

        // 24. Rod Cutting (5)
        check({rod}(4, new int[]{{1,5,8,9}}) == 10, "r1"); cases++;
        check({rod}(8, new int[]{{1,5,8,9,10,17,17,20}}) == 22, "r2"); cases++;
        check({rod}(0, new int[]{{1,5,8,9}}) == 0, "r3"); cases++;
        check({rod}(1, new int[]{{5}}) == 5, "r4"); cases++;
        check({rod}(3, new int[]{{2,3,4}}) == 6, "r5"); cases++;

        // 25. Subset Sum (5)
        check({ssum}(new int[]{{3,34,4,12,5,2}}, 9), "s1"); cases++;
        check(!{ssum}(new int[]{{3,34,4,12,5,2}}, 30), "s2"); cases++;
        check({ssum}(new int[]{{3,34,4,12,5,2}}, 0), "s3"); cases++;
        check({ssum}(new int[]{{0,0,5,5}}, 10), "s4"); cases++;
        check(!{ssum}(new int[]{{0,0,5}}, 3), "s5"); cases++;

        System.out.println("{tag} cases=" + cases);
    }}
}}
""".strip() + "\n"


def main():
    if len(sys.argv) < 3:
        raise SystemExit("Usage: advanced-fixtures.py <c|cpp|python|js|java> <out> [--educational]")
    lang, out = sys.argv[1], sys.argv[2]
    educational = "--educational" in sys.argv[3:]
    generators = {
        "c": lambda: c_code(educational),
        "cpp": lambda: cpp_code(educational),
        "python": lambda: py_code(educational),
        "js": lambda: js_code(educational),
        "java": lambda: java_code(educational),
    }
    if lang not in generators:
        raise SystemExit(f"Unsupported language: {lang}")
    with open(out, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(generators[lang]())


if __name__ == "__main__":
    main()
