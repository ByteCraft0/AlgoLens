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

namespace algolens_impl_sentinel_linear_search {
#define main algolens_unused_main
#include "../../../../implementations/cpp/sentinel_linear_search.cpp"
#undef main
} // namespace algolens_impl_sentinel_linear_search

namespace algolens {
namespace searching {

int sentinel_linear_search(const std::vector<int>& arr, int target) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    std::vector<int> copy(arr);
    return algolens_impl_sentinel_linear_search::sentinelLinearSearch(copy, target);
}

} // namespace searching
} // namespace algolens
