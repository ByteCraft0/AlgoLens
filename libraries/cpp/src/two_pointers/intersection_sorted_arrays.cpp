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

namespace algolens_impl_intersection_sorted_arrays {
#define main algolens_unused_main
#include "../../../../implementations/cpp/intersection_sorted_arrays.cpp"
#undef main
} // namespace algolens_impl_intersection_sorted_arrays

namespace algolens {
namespace two_pointers {

std::vector<int> intersection_sorted_arrays(const std::vector<int>& a, const std::vector<int>& b) {
    return algolens_impl_intersection_sorted_arrays::intersectionSortedArrays(a, b);
}

} // namespace two_pointers
} // namespace algolens
