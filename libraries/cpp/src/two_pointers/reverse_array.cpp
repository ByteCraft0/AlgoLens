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

namespace algolens_impl_reverse_array {
#define main algolens_unused_main
#include "../../../../implementations/cpp/reverse_array.cpp"
#undef main
} // namespace algolens_impl_reverse_array

namespace algolens {
namespace two_pointers {

void reverse_array(std::vector<int>& arr) {
    algolens_impl_reverse_array::reverseArray(arr);
}

} // namespace two_pointers
} // namespace algolens
