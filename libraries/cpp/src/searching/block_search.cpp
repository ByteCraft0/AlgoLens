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

namespace algolens_impl_block_search {
#define main algolens_unused_main
#include "../../../../implementations/cpp/block_search.cpp"
#undef main
} // namespace algolens_impl_block_search

namespace algolens {
namespace searching {

int block_search(const std::vector<int>& arr, int target, int block_size) {
    if (block_size < 0) {
        throw std::invalid_argument("block_size must be >= 0");
    }
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    return algolens_impl_block_search::blockSearch(arr, target, block_size);
}

} // namespace searching
} // namespace algolens
