#include "algolens/searching.h"
#include "../internal.h"

#define sortedMatrixSearch algolens_tu_sorted_matrix_search_sortedMatrixSearch
#define main algolens_tu_sorted_matrix_search_main
#include "../../../../implementations/c/sorted_matrix_search.c"
#undef sortedMatrixSearch
#undef main

algolens_status_t algolens_sorted_matrix_search(
    const int *matrix,
    size_t rows,
    size_t cols,
    int target,
    algolens_matrix_coord_t *out_coord
) {
    if (out_coord == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    out_coord->found = 0;
    out_coord->row = -1;
    out_coord->col = -1;
    if (rows == 0 || cols == 0) {
        return ALGOLENS_OK;
    }
    if (matrix == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    if (rows > (size_t)INT_MAX || cols > (size_t)INT_MAX || rows > (size_t)INT_MAX / cols) {
        return ALGOLENS_ERR_OVERFLOW;
    }
    MatrixCoord mc = algolens_tu_sorted_matrix_search_sortedMatrixSearch(matrix, (int)rows, (int)cols, target);
    out_coord->found = mc.found;
    out_coord->row = mc.row;
    out_coord->col = mc.col;
    return ALGOLENS_OK;
}
