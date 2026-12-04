#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <limits>
#include <memory>
#include <random>
#include <stdexcept>
#include <utility>
#include <vector>
#include "algolens/sorting.hpp"

namespace algolens_impl_quick_sort_randomized {
#define main algolens_unused_main
#include "../../../../implementations/cpp/quick_sort_randomized.cpp"
#undef main
} // namespace algolens_impl_quick_sort_randomized

namespace algolens {
namespace sorting {

void randomized_quick_sort(std::vector<int>& arr, std::uint32_t seed) {
    std::mt19937 rng(seed);
    randomized_quick_sort(arr, rng);
}

void randomized_quick_sort(std::vector<int>& arr, std::mt19937& rng) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    if (arr.size() > 1) {
        algolens_impl_quick_sort_randomized::randomizedQuickSort(arr, 0, static_cast<int>(arr.size()) - 1, rng);
    }
}

} // namespace sorting
} // namespace algolens
