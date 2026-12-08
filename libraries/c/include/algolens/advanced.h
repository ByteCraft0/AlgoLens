#ifndef ALGOLENS_ADVANCED_H
#define ALGOLENS_ADVANCED_H

#include "common.h"
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct algolens_advanced_result {
    int *values;
    size_t len;
    int flag;
    int count;
    int64_t scalar;
    double decimal_value;
} algolens_advanced_result_t;

void algolens_advanced_result_free(algolens_advanced_result_t *res);

algolens_status_t algolens_fibonacci_recursion(int n, algolens_advanced_result_t *out);
algolens_status_t algolens_tower_of_hanoi(int disks, algolens_advanced_result_t *out);
algolens_status_t algolens_recursive_subsets(const int *items, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_n_queens(int n, algolens_advanced_result_t *out);
algolens_status_t algolens_sudoku_solver(int board[81], algolens_advanced_result_t *out);
algolens_status_t algolens_rat_in_a_maze(const int *maze, size_t rows, size_t cols, algolens_advanced_result_t *out);
algolens_status_t algolens_permutations(const int *items, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_combination_sum(const int *candidates, size_t n, int target, algolens_advanced_result_t *out);
algolens_status_t algolens_word_search(const char *grid, size_t rows, size_t cols, const char *word, algolens_advanced_result_t *out);
algolens_status_t algolens_activity_selection(const int *starts, const int *finishes, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_fractional_knapsack(int capacity, const int *weights, const int *values, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_job_sequencing(const int *deadlines, const int *profits, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_huffman_coding(const int *freqs, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_jump_game(const int *nums, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_minimum_platforms(const int *arrivals, const int *departures, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_fibonacci_dp(int n, algolens_advanced_result_t *out);
algolens_status_t algolens_zero_one_knapsack(int capacity, const int *weights, const int *values, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_longest_common_subsequence(const char *a, const char *b, algolens_advanced_result_t *out);
algolens_status_t algolens_longest_increasing_subsequence(const int *nums, size_t n, algolens_advanced_result_t *out);
algolens_status_t algolens_edit_distance(const char *a, const char *b, algolens_advanced_result_t *out);
algolens_status_t algolens_coin_change_minimum(const int *coins, size_t k, int amount, algolens_advanced_result_t *out);
algolens_status_t algolens_coin_change_count(const int *coins, size_t k, int amount, algolens_advanced_result_t *out);
algolens_status_t algolens_matrix_chain_multiplication(const int *dims, size_t dims_len, algolens_advanced_result_t *out);
algolens_status_t algolens_rod_cutting(int length, const int *prices, size_t prices_len, algolens_advanced_result_t *out);
algolens_status_t algolens_subset_sum(const int *items, size_t n, int target, algolens_advanced_result_t *out);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_ADVANCED_H */
