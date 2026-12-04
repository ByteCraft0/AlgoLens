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

namespace algolens_impl_three_sum {
#define main algolens_unused_main
#include "../../../../implementations/cpp/three_sum.cpp"
#undef main
} // namespace algolens_impl_three_sum

namespace algolens {
namespace two_pointers {

std::vector<std::vector<int>> three_sum(const std::vector<int>& nums, long long target) {
    return algolens_impl_three_sum::threeSum(nums, target);
}

} // namespace two_pointers
} // namespace algolens
