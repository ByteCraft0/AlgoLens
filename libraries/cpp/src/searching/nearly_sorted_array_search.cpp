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
#include "algolens/searching.hpp"

namespace algolens_impl_nearly_sorted_array_search {
#define main algolens_unused_main
#include "../../../../implementations/cpp/nearly_sorted_array_search.cpp"
#undef main
} // namespace algolens_impl_nearly_sorted_array_search

namespace algolens {
namespace searching {

int nearly_sorted_array_search(const std::vector<int>& arr, int target) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    return algolens_impl_nearly_sorted_array_search::nearlySortedArraySearch(arr, target);
}

} // namespace searching
} // namespace algolens
