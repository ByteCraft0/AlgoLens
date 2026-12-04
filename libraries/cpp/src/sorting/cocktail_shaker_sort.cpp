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

namespace algolens_impl_cocktail_shaker_sort {
#define main algolens_unused_main
#include "../../../../implementations/cpp/cocktail_shaker_sort.cpp"
#undef main
} // namespace algolens_impl_cocktail_shaker_sort

namespace algolens {
namespace sorting {

void cocktail_shaker_sort(std::vector<int>& arr) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    algolens_impl_cocktail_shaker_sort::cocktailShakerSort(arr);
}

} // namespace sorting
} // namespace algolens
