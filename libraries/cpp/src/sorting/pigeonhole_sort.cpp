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

namespace algolens_impl_pigeonhole_sort {
#define main algolens_unused_main
#include "../../../../implementations/cpp/pigeonhole_sort.cpp"
#undef main
} // namespace algolens_impl_pigeonhole_sort

namespace algolens {
namespace sorting {

void pigeonhole_sort(std::vector<int>& arr) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    if (arr.size() <= 1) return;
    int min_val = *std::min_element(arr.begin(), arr.end());
    int max_val = *std::max_element(arr.begin(), arr.end());
    long long span = static_cast<long long>(max_val) - static_cast<long long>(min_val) + 1LL;
    if (span <= 0 || span > MAX_PIGEONHOLE_RANGE) {
        throw std::invalid_argument("Value range exceeds safe library limit");
    }
    algolens_impl_pigeonhole_sort::pigeonholeSort(arr);
}

} // namespace sorting
} // namespace algolens
