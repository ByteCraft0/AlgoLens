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

namespace algolens_impl_lower_bound {
#define main algolens_unused_main
#include "../../../../implementations/cpp/lower_bound.cpp"
#undef main
} // namespace algolens_impl_lower_bound

namespace algolens {
namespace searching {

int lower_bound(const std::vector<int>& arr, int target) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    return algolens_impl_lower_bound::lowerBound(arr, target);
}

} // namespace searching
} // namespace algolens
