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

namespace algolens_impl_insertion_sort {
#define main algolens_unused_main
#include "../../../../implementations/cpp/insertion_sort.cpp"
#undef main
} // namespace algolens_impl_insertion_sort

namespace algolens {
namespace sorting {

void insertion_sort(std::vector<int>& arr) {
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    algolens_impl_insertion_sort::insertionSort(arr);
}

} // namespace sorting
} // namespace algolens
