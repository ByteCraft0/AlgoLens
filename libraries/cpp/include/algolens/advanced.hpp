#ifndef ALGOLENS_CPP_ADVANCED_HPP
#define ALGOLENS_CPP_ADVANCED_HPP

#include <cstdint>
#include <string>
#include <utility>
#include <vector>

namespace algolens {
namespace advanced {

struct AdvancedResult {
    std::vector<int> values;
    bool flag = false;
    int count = 0;
    std::int64_t scalar = 0;
    double decimal_value = 0.0;
};

AdvancedResult fibonacci_recursion(int n);
AdvancedResult tower_of_hanoi(int disks);
AdvancedResult recursive_subsets(const std::vector<int>& items);
AdvancedResult n_queens(int n);
AdvancedResult sudoku_solver(std::vector<std::vector<int>>& board);
AdvancedResult rat_in_a_maze(const std::vector<std::vector<int>>& maze);
AdvancedResult permutations(std::vector<int> items);
AdvancedResult combination_sum(std::vector<int> candidates, int target);
AdvancedResult word_search(const std::vector<std::string>& grid, const std::string& word);
AdvancedResult activity_selection(std::vector<std::pair<int, int>> activities);
AdvancedResult fractional_knapsack(int capacity, std::vector<std::pair<int, int>> items);
AdvancedResult job_sequencing(std::vector<std::pair<int, int>> jobs);
AdvancedResult huffman_coding(const std::vector<int>& freqs);
AdvancedResult jump_game(const std::vector<int>& nums);
AdvancedResult minimum_platforms(std::vector<int> arrivals, std::vector<int> departures);
AdvancedResult fibonacci_dp(int n);
AdvancedResult zero_one_knapsack(int capacity, const std::vector<int>& weights, const std::vector<int>& values);
AdvancedResult longest_common_subsequence(const std::string& a, const std::string& b);
AdvancedResult longest_increasing_subsequence(const std::vector<int>& nums);
AdvancedResult edit_distance(const std::string& a, const std::string& b);
AdvancedResult coin_change_minimum(const std::vector<int>& coins, int amount);
AdvancedResult coin_change_count(const std::vector<int>& coins, int amount);
AdvancedResult matrix_chain_multiplication(const std::vector<int>& dims);
AdvancedResult rod_cutting(int length, const std::vector<int>& prices);
AdvancedResult subset_sum(const std::vector<int>& items, int target);

} // namespace advanced
} // namespace algolens

#endif // ALGOLENS_CPP_ADVANCED_HPP
