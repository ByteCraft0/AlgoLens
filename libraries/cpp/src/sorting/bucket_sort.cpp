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

namespace algolens_impl_bucket_sort {
#define main algolens_unused_main
#include "../../../../implementations/cpp/bucket_sort.cpp"
#undef main
} // namespace algolens_impl_bucket_sort

namespace algolens {
namespace sorting {

void bucket_sort(std::vector<int>& arr, int bucket_count) {
    if (bucket_count <= 0) {
        throw std::invalid_argument("bucket_count must be >= 1");
    }
    if (arr.size() > static_cast<size_t>(std::numeric_limits<int>::max())) {
        throw std::length_error("Array length exceeds int max");
    }
    algolens_impl_bucket_sort::bucketSort(arr, bucket_count);
}

} // namespace sorting
} // namespace algolens
