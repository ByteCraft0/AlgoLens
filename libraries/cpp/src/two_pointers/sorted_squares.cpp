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

namespace algolens_impl_sorted_squares {
#define main algolens_unused_main
#include "../../../../implementations/cpp/sorted_squares.cpp"
#undef main
} // namespace algolens_impl_sorted_squares

namespace algolens {
namespace two_pointers {

std::vector<long long> sorted_squares(const std::vector<int>& arr) {
    return algolens_impl_sorted_squares::sortedSquares(arr);
}

} // namespace two_pointers
} // namespace algolens
