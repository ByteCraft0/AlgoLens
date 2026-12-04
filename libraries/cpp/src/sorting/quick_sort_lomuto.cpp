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

namespace algolens_impl_quick_sort_lomuto {
#define main algolens_unused_main
#include "../../../../implementations/cpp/quick_sort_lomuto.cpp"
#undef main
} // namespace algolens_impl_quick_sort_lomuto

namespace algolens {
namespace sorting {

void quick_sort_lomuto(std::vector<int>& arr) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    if (arr.size() > 1) {
        algolens_impl_quick_sort_lomuto::quickSort(arr, 0, static_cast<int>(arr.size()) - 1);
    }
}

} // namespace sorting
} // namespace algolens
