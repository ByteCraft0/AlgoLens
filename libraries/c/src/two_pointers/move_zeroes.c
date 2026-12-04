#include "algolens/two_pointers.h"
#include "../internal.h"

#define moveZeroes algolens_tu_move_zeroes_moveZeroes
#define main algolens_tu_move_zeroes_main
#include "../../../../implementations/c/move_zeroes.c"
#undef moveZeroes
#undef main

algolens_status_t algolens_move_zeroes(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_move_zeroes_moveZeroes(arr, (int)n);
    return ALGOLENS_OK;
}
