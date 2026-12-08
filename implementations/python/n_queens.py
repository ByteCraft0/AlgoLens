def solve_n_queens(n):
    if n < 1:
        return []
    queens = [-1] * n
    solutions = []

    def safe(row, col):
        return all(queens[r] != col and abs(row - r) != abs(col - queens[r]) for r in range(row))

    def dfs(row):
        if row == n:
            solutions.append(list(queens))
            return
        for col in range(n):
            if safe(row, col):
                queens[row] = col
                dfs(row + 1)
                queens[row] = -1

    dfs(0)
    return solutions
