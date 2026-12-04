#ifndef ALGOLENS_CPP_SORTING_HPP
#define ALGOLENS_CPP_SORTING_HPP

#include "common.hpp"
#include <cstdint>
#include <random>
#include <vector>

namespace algolens {
namespace sorting {

constexpr long long MAX_COUNTING_RANGE = 10000LL;
constexpr long long MAX_PIGEONHOLE_RANGE = 10000LL;

void bubble_sort(std::vector<int>& arr);
void selection_sort(std::vector<int>& arr);
void insertion_sort(std::vector<int>& arr);
void merge_sort(std::vector<int>& arr);
void quick_sort_lomuto(std::vector<int>& arr);
void quick_sort_hoare(std::vector<int>& arr);
void heap_sort(std::vector<int>& arr);
void shell_sort(std::vector<int>& arr);

// Throws std::invalid_argument if (max - min + 1) > MAX_COUNTING_RANGE.
void counting_sort(std::vector<int>& arr);

// Throws std::invalid_argument on negative elements.
void radix_sort(std::vector<int>& arr);

// Throws std::invalid_argument if bucket_count <= 0.
void bucket_sort(std::vector<int>& arr, int bucket_count = 5);

void cocktail_shaker_sort(std::vector<int>& arr);
void comb_sort(std::vector<int>& arr);
void gnome_sort(std::vector<int>& arr);
void cycle_sort(std::vector<int>& arr);

// Throws std::invalid_argument if (max - min + 1) > MAX_PIGEONHOLE_RANGE.
void pigeonhole_sort(std::vector<int>& arr);

void tim_sort(std::vector<int>& arr);
void intro_sort(std::vector<int>& arr);
void three_way_quick_sort(std::vector<int>& arr);

// Deterministic local RNG state (no global mutable state).
void randomized_quick_sort(std::vector<int>& arr, std::uint32_t seed = 42u);
void randomized_quick_sort(std::vector<int>& arr, std::mt19937& rng);

// Throws std::invalid_argument if arr.size() is not 0 or a power of two.
void bitonic_sort(std::vector<int>& arr);

void odd_even_sort(std::vector<int>& arr);
void pancake_sort(std::vector<int>& arr);
void strand_sort(std::vector<int>& arr);
void tree_sort(std::vector<int>& arr);

} // namespace sorting
} // namespace algolens

#endif // ALGOLENS_CPP_SORTING_HPP
