#include <vector>

static bool sdkValid(const std::vector<std::vector<int>>& b, int r, int c, int v) {
    for (int i = 0; i < 9; ++i) {
        if (b[r][i] == v || b[i][c] == v) return false;
        if (b[3 * (r / 3) + i / 3][3 * (c / 3) + i % 3] == v) return false;
    }
    return true;
}

static bool sdkSolve(std::vector<std::vector<int>>& b) {
    for (int r = 0; r < 9; ++r) {
        for (int c = 0; c < 9; ++c) {
            if (b[r][c] != 0) continue;
            for (int v = 1; v <= 9; ++v) {
                if (sdkValid(b, r, c, v)) {
                    b[r][c] = v;
                    if (sdkSolve(b)) return true;
                    b[r][c] = 0;
                }
            }
            return false;
        }
    }
    return true;
}

bool solveSudoku(std::vector<std::vector<int>>& board) {
    if (board.size() != 9) return false;
    for (int r = 0; r < 9; ++r) {
        if (board[r].size() != 9) return false;
        for (int c = 0; c < 9; ++c) {
            int v = board[r][c];
            if (v < 0 || v > 9) return false;
            if (v != 0) {
                board[r][c] = 0;
                if (!sdkValid(board, r, c, v)) { board[r][c] = v; return false; }
                board[r][c] = v;
            }
        }
    }
    return sdkSolve(board);
}
