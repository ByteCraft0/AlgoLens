#ifndef ALGOLENS_CPP_TWO_POINTERS_HPP
#define ALGOLENS_CPP_TWO_POINTERS_HPP

#include "common.hpp"
#include <utility>
#include <vector>

namespace algolens {
namespace two_pointers {

std::pair<int, int> pair_with_target_sum(const std::vector<int>& arr, long long target);

// Throws std::invalid_argument on negative heights.
long long container_with_most_water(const std::vector<int>& height);

// Throws std::invalid_argument on negative heights.
long long trapping_rain_water(const std::vector<int>& height);

void reverse_array(std::vector<int>& arr);
std::vector<long long> sorted_squares(const std::vector<int>& arr);
int remove_duplicates_sorted_array(std::vector<int>& arr);
int remove_element(std::vector<int>& arr, int target_val);
void move_zeroes(std::vector<int>& arr);
std::vector<int> merge_two_sorted_arrays(const std::vector<int>& a, const std::vector<int>& b);
std::vector<int> intersection_sorted_arrays(const std::vector<int>& a, const std::vector<int>& b);
std::vector<std::vector<int>> three_sum(const std::vector<int>& nums, long long target = 0LL);
std::vector<std::vector<int>> four_sum(const std::vector<int>& nums, long long target = 0LL);

// Throws std::invalid_argument if any element is outside {0, 1, 2}.
void dutch_national_flag(std::vector<int>& arr);

int partition_array(std::vector<int>& arr, int pivot);

} // namespace two_pointers
} // namespace algolens

#endif // ALGOLENS_CPP_TWO_POINTERS_HPP
