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

namespace algolens_impl_dutch_national_flag {
#define main algolens_unused_main
#include "../../../../implementations/cpp/dutch_national_flag.cpp"
#undef main
} // namespace algolens_impl_dutch_national_flag

namespace algolens {
namespace two_pointers {

void dutch_national_flag(std::vector<int>& arr) {
    for (int v : arr) {
        if (v < 0 || v > 2) throw std::invalid_argument("dutch_national_flag requires values in {0, 1, 2}");
    }
    algolens_impl_dutch_national_flag::dutchNationalFlag(arr);
}

} // namespace two_pointers
} // namespace algolens
