#ifndef ALGOLENS_CPP_SEARCHING_HPP
#define ALGOLENS_CPP_SEARCHING_HPP

#include "common.hpp"
#include <utility>
#include <vector>

namespace algolens {
namespace searching {

int linear_search(const std::vector<int>& arr, int target);
int sentinel_linear_search(const std::vector<int>& arr, int target);
int binary_search_iterative(const std::vector<int>& arr, int target);
int binary_search_recursive(const std::vector<int>& arr, int target);
int jump_search(const std::vector<int>& arr, int target, int block_size = 0);
int interpolation_search(const std::vector<int>& arr, int target);
int exponential_search(const std::vector<int>& arr, int target);
int fibonacci_search(const std::vector<int>& arr, int target);
int ternary_search(const std::vector<int>& arr, int target);
int uniform_binary_search(const std::vector<int>& arr, int target);
int meta_binary_search(const std::vector<int>& arr, int target);
int galloping_search(const std::vector<int>& arr, int target, int start_hint = 0);
int block_search(const std::vector<int>& arr, int target, int block_size = 0);
int first_occurrence_search(const std::vector<int>& arr, int target);
int last_occurrence_search(const std::vector<int>& arr, int target);
int lower_bound(const std::vector<int>& arr, int target);
int upper_bound(const std::vector<int>& arr, int target);
int rotated_array_search(const std::vector<int>& arr, int target);
int nearly_sorted_array_search(const std::vector<int>& arr, int target);

// Throws std::invalid_argument on ragged (non-rectangular) matrices.
std::pair<int, int> sorted_matrix_search(const std::vector<std::vector<int>>& matrix, int target);

} // namespace searching
} // namespace algolens

#endif // ALGOLENS_CPP_SEARCHING_HPP
