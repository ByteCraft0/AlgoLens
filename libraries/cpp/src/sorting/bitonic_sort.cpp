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

namespace algolens_impl_bitonic_sort {
#define main algolens_unused_main
#include "../../../../implementations/cpp/bitonic_sort.cpp"
#undef main
} // namespace algolens_impl_bitonic_sort

namespace algolens {
namespace sorting {

void bitonic_sort(std::vector<int>& arr) {
    size_t n = arr.size();
    if (n > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    if (n <= 1) return;
    if ((n & (n - 1)) != 0) {
        throw std::invalid_argument("bitonic_sort requires power-of-two array length");
    }
    algolens_impl_bitonic_sort::bitonicSortRange(arr, 0, static_cast<int>(n), true);
}

} // namespace sorting
} // namespace algolens
