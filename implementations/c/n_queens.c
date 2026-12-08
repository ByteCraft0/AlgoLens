#include <stdlib.h>

static int nq_safe(const int *queens, int row, int col) {
    for (int r = 0; r < row; ++r) {
        int c = queens[r];
        int diff = row - r;
        if (c == col || c - col == diff || col - c == diff) return 0;
    }
    return 1;
}

static void nq_solve(int n, int row, int *queens, int *count, int *first_sol) {
    if (row == n) {
        if (*count == 0 && first_sol) {
            for (int i = 0; i < n; ++i) first_sol[i] = queens[i];
        }
        (*count)++;
        return;
    }
    for (int col = 0; col < n; ++col) {
        if (nq_safe(queens, row, col)) {
            queens[row] = col;
            nq_solve(n, row + 1, queens, count, first_sol);
            queens[row] = -1;
        }
    }
}

int solve_n_queens(int n, int *out_first_solution) {
    if (n < 1 || n > 12) return -1;
    int *queens = (int *)malloc((size_t)n * sizeof(int));
    if (!queens) return -1;
    for (int i = 0; i < n; ++i) queens[i] = -1;
    int count = 0;
    nq_solve(n, 0, queens, &count, out_first_solution);
    free(queens);
    return count;
}
