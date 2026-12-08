static int sdk_valid(const int board[81], int r, int c, int val) {
    for (int i = 0; i < 9; ++i) {
        if (board[r * 9 + i] == val || board[i * 9 + c] == val) return 0;
        int br = 3 * (r / 3) + (i / 3);
        int bc = 3 * (c / 3) + (i % 3);
        if (board[br * 9 + bc] == val) return 0;
    }
    return 1;
}

static int sdk_dfs(int board[81]) {
    for (int r = 0; r < 9; ++r) {
        for (int c = 0; c < 9; ++c) {
            if (board[r * 9 + c] != 0) continue;
            for (int v = 1; v <= 9; ++v) {
                if (sdk_valid(board, r, c, v)) {
                    board[r * 9 + c] = v;
                    if (sdk_dfs(board)) return 1;
                    board[r * 9 + c] = 0;
                }
            }
            return 0;
        }
    }
    return 1;
}

int solve_sudoku(int board[81]) {
    if (!board) return 0;
    for (int r = 0; r < 9; ++r) {
        for (int c = 0; c < 9; ++c) {
            int v = board[r * 9 + c];
            if (v < 0 || v > 9) return 0;
            if (v != 0) {
                board[r * 9 + c] = 0;
                if (!sdk_valid(board, r, c, v)) {
                    board[r * 9 + c] = v;
                    return 0;
                }
                board[r * 9 + c] = v;
            }
        }
    }
    return sdk_dfs(board);
}
