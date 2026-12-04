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

namespace algolens_impl_container_with_most_water {
#define main algolens_unused_main
#include "../../../../implementations/cpp/container_with_most_water.cpp"
#undef main
} // namespace algolens_impl_container_with_most_water

namespace algolens {
namespace two_pointers {

long long container_with_most_water(const std::vector<int>& height) {
    for (int h : height) {
        if (h < 0) throw std::invalid_argument("Heights must be non-negative");
    }
    return algolens_impl_container_with_most_water::containerWithMostWater(height);
}

} // namespace two_pointers
} // namespace algolens
