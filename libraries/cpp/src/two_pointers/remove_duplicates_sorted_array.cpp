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

namespace algolens_impl_remove_duplicates_sorted_array {
#define main algolens_unused_main
#include "../../../../implementations/cpp/remove_duplicates_sorted_array.cpp"
#undef main
} // namespace algolens_impl_remove_duplicates_sorted_array

namespace algolens {
namespace two_pointers {

int remove_duplicates_sorted_array(std::vector<int>& arr) {
    return algolens_impl_remove_duplicates_sorted_array::removeDuplicatesSortedArray(arr);
}

} // namespace two_pointers
} // namespace algolens
