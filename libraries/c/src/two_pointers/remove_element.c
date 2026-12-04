#include "algolens/two_pointers.h"
#include "../internal.h"

#define removeElement algolens_tu_remove_element_removeElement
#define main algolens_tu_remove_element_main
#include "../../../../implementations/c/remove_element.c"
#undef removeElement
#undef main

algolens_status_t algolens_remove_element(
    int *arr,
    size_t n,
    int target_val,
    size_t *out_len
) {
    if (out_len == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_len = 0;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_len = (size_t)algolens_tu_remove_element_removeElement(arr, (int)n, target_val);
    return ALGOLENS_OK;
}
