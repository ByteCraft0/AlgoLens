#include "algolens/two_pointers.h"
#include "../internal.h"

#define dutchNationalFlag algolens_tu_dutch_national_flag_dutchNationalFlag
#define main algolens_tu_dutch_national_flag_main
#include "../../../../implementations/c/dutch_national_flag.c"
#undef dutchNationalFlag
#undef main

algolens_status_t algolens_dutch_national_flag(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    return (algolens_tu_dutch_national_flag_dutchNationalFlag(arr, (int)n) == 1)
        ? ALGOLENS_OK
        : ALGOLENS_ERR_INVALID_DOMAIN;
}
