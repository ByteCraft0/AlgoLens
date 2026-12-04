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
#include "algolens/two_pointers.hpp"

namespace algolens_impl_partition_array {
#define main algolens_unused_main
#include "../../../../implementations/cpp/partition_array.cpp"
#undef main
} // namespace algolens_impl_partition_array

namespace algolens {
namespace two_pointers {

int partition_array(std::vector<int>& arr, int pivot) {
    return algolens_impl_partition_array::partitionArray(arr, pivot);
}

} // namespace two_pointers
} // namespace algolens
