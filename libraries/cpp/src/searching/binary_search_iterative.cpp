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

namespace algolens_impl_binary_search_iterative {
#define main algolens_unused_main
#include "../../../../implementations/cpp/binary_search_iterative.cpp"
#undef main
} // namespace algolens_impl_binary_search_iterative

namespace algolens {
namespace searching {

int binary_search_iterative(const std::vector<int>& arr, int target) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    return algolens_impl_binary_search_iterative::binarySearchIterative(arr, target);
}

} // namespace searching
} // namespace algolens
