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

namespace algolens_impl_pair_with_target_sum {
#define main algolens_unused_main
#include "../../../../implementations/cpp/pair_with_target_sum.cpp"
#undef main
} // namespace algolens_impl_pair_with_target_sum

namespace algolens {
namespace two_pointers {

std::pair<int, int> pair_with_target_sum(const std::vector<int>& arr, long long target) {
    return algolens_impl_pair_with_target_sum::pairWithTargetSum(arr, target);
}

} // namespace two_pointers
} // namespace algolens
