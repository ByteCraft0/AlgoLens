#ifndef ALGOLENS_INTERNAL_H
#define ALGOLENS_INTERNAL_H

#include "algolens/common.h"
#include <limits.h>
#include <stdlib.h>

void *algolens_safe_malloc(size_t count, size_t elem_size);
void *algolens_safe_calloc(size_t count, size_t elem_size);
void *algolens_safe_realloc(void *ptr, size_t count, size_t elem_size);

algolens_status_t algolens_validate_array_arg(const int *arr, size_t n);

#endif /* ALGOLENS_INTERNAL_H */
