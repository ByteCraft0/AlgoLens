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

namespace algolens_impl_remove_element {
#define main algolens_unused_main
#include "../../../../implementations/cpp/remove_element.cpp"
#undef main
} // namespace algolens_impl_remove_element

namespace algolens {
namespace two_pointers {

int remove_element(std::vector<int>& arr, int target_val) {
    return algolens_impl_remove_element::removeElement(arr, target_val);
}

} // namespace two_pointers
} // namespace algolens
