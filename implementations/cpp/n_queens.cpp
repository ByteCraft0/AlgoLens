#include <cmath>
#include <vector>

static bool isSafe(const std::vector<int>& queens, int row, int col) {
    for (int r = 0; r < row; ++r) {
        if (queens[r] == col || std::abs(row - r) == std::abs(col - queens[r])) return false;
    }
    return true;
}

static void solveNq(int n, int row, std::vector<int>& queens, std::vector<std::vector<int>>& solutions) {
    if (row == n) { solutions.push_back(queens); return; }
    for (int col = 0; col < n; ++col) {
        if (isSafe(queens, row, col)) {
            queens[row] = col;
            solveNq(n, row + 1, queens, solutions);
            queens[row] = -1;
        }
    }
}

std::vector<std::vector<int>> solveNQueens(int n) {
    std::vector<std::vector<int>> solutions;
    if (n < 1 || n > 12) return solutions;
    std::vector<int> queens(n, -1);
    solveNq(n, 0, queens, solutions);
    return solutions;
}
