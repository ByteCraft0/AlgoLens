def solve_sudoku(board):
    def valid(r, c, v):
        for i in range(9):
            if board[r][i] == v or board[i][c] == v:
                return False
            if board[3 * (r // 3) + i // 3][3 * (c // 3) + i % 3] == v:
                return False
        return True

    for r in range(9):
        for c in range(9):
            v = board[r][c]
            if not isinstance(v, int) or v < 0 or v > 9:
                return False
            if v != 0:
                board[r][c] = 0
                if not valid(r, c, v):
                    board[r][c] = v
                    return False
                board[r][c] = v

    def dfs():
        for r in range(9):
            for c in range(9):
                if board[r][c] == 0:
                    for v in range(1, 10):
                        if valid(r, c, v):
                            board[r][c] = v
                            if dfs():
                                return True
                            board[r][c] = 0
                    return False
        return True

    return dfs()
