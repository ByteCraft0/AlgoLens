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
#include "algolens/searching.hpp"

namespace algolens_impl_sorted_matrix_search {
#define main algolens_unused_main
#include "../../../../implementations/cpp/sorted_matrix_search.cpp"
#undef main
} // namespace algolens_impl_sorted_matrix_search

namespace algolens {
namespace searching {

std::pair<int, int> sorted_matrix_search(const std::vector<std::vector<int>>& matrix, int target) {
    if (!matrix.empty()) {
        size_t cols = matrix[0].size();
        for (const auto& row : matrix) {
            if (row.size() != cols) {
                throw std::invalid_argument("Matrix rows must have uniform length");
            }
        }
    }
    return algolens_impl_sorted_matrix_search::sortedMatrixSearch(matrix, target);
}

} // namespace searching
} // namespace algolens
