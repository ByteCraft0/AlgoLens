#include "algolens/two_pointers.h"
#include "../internal.h"

#define reverseArray algolens_tu_reverse_array_reverseArray
#define main algolens_tu_reverse_array_main
#include "../../../../implementations/c/reverse_array.c"
#undef reverseArray
#undef main

algolens_status_t algolens_reverse_array(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_reverse_array_reverseArray(arr, (int)n);
    return ALGOLENS_OK;
}
