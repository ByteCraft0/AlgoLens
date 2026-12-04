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

namespace algolens_impl_galloping_search {
#define main algolens_unused_main
#include "../../../../implementations/cpp/galloping_search.cpp"
#undef main
} // namespace algolens_impl_galloping_search

namespace algolens {
namespace searching {

int galloping_search(const std::vector<int>& arr, int target, int start_hint) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    return algolens_impl_galloping_search::gallopingSearch(arr, target, start_hint);
}

} // namespace searching
} // namespace algolens
