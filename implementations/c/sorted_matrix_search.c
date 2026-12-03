/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>

typedef struct {
    int found;
    int row;
    int col;
} MatrixCoord;

/*
 * Search in Sorted 2D Matrix (Staircase Search)
 * Each row is sorted left-to-right and each column is sorted top-to-bottom.
 * Starts at top-right corner (0, cols - 1) and eliminates one row or column per comparison.
 * Time: O(1) best, O(rows + cols) average/worst | Auxiliary Space: O(1)
 */
MatrixCoord sortedMatrixSearch(const int *matrix, int rows, int cols, int target) {
    MatrixCoord notFound = {0, -1, -1};
    if (matrix == NULL || rows <= 0 || cols <= 0) {
        return notFound;
    }

    int row = 0;
    int col = cols - 1;
    while (row < rows && col >= 0) {
        int val = matrix[row * cols + col];
        if (val == target) {
            MatrixCoord res = {1, row, col};
            return res;
        }
        if (val > target) {
            col--;
        } else {
            row++;
        }
    }
    return notFound;
}

int main(void) {
    int mat[4][4] = {
        {10, 20, 30, 40},
        {15, 25, 35, 45},
        {27, 29, 37, 48},
        {32, 33, 39, 50}
    };
    int target = 29;
    MatrixCoord res = sortedMatrixSearch(&mat[0][0], 4, 4, target);
    printf("Sorted Matrix Search target=%d -> found=%d (%d, %d)\n", target, res.found, res.row, res.col);
    return 0;
}
