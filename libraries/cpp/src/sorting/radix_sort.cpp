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

namespace algolens_impl_radix_sort {
#define main algolens_unused_main
#include "../../../../implementations/cpp/radix_sort.cpp"
#undef main
} // namespace algolens_impl_radix_sort

namespace algolens {
namespace sorting {

void radix_sort(std::vector<int>& arr) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    for (int v : arr) {
        if (v < 0) {
            throw std::invalid_argument("radix_sort requires non-negative integers");
        }
    }
    algolens_impl_radix_sort::radixSort(arr);
}

} // namespace sorting
} // namespace algolens
