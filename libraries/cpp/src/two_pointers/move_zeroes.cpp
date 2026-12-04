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

namespace algolens_impl_move_zeroes {
#define main algolens_unused_main
#include "../../../../implementations/cpp/move_zeroes.cpp"
#undef main
} // namespace algolens_impl_move_zeroes

namespace algolens {
namespace two_pointers {

void move_zeroes(std::vector<int>& arr) {
    algolens_impl_move_zeroes::moveZeroes(arr);
}

} // namespace two_pointers
} // namespace algolens
