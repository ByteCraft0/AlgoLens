#include <utility>
#include <vector>

std::pair<int, int> sortedMatrixSearch(const std::vector<std::vector<int>>& matrix, int target) {
    if (matrix.empty() || matrix[0].empty()) return {-1, -1};
    int rows = static_cast<int>(matrix.size());
    int cols = static_cast<int>(matrix[0].size());

    int row = 0;
    int col = cols - 1;
    while (row < rows && col >= 0) {
        if (matrix[row][col] == target) {
            return {row, col};
        }
        if (matrix[row][col] > target) {
            col--;
        } else {
            row++;
        }
    }
    return {-1, -1};
}
