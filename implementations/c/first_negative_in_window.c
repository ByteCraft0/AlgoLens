#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_first_negative_in_window(const int *values, size_t length, int k, algolens_window_result *out) {
    if (!out || (!values && length)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    if (k < 1 || (size_t)k > length) return ALGOLENS_ERR_INVALID_DOMAIN;
    if (length > SIZE_MAX / sizeof(*out->items)) return ALGOLENS_ERR_OVERFLOW;
    out->items = calloc(length ? length : 1, sizeof(*out->items));
    if (!out->items) return ALGOLENS_ERR_ALLOC;
    if ((size_t)k > SIZE_MAX / sizeof(size_t)) { free(out->items); out->items = NULL; return ALGOLENS_ERR_OVERFLOW; }
    size_t *queue = calloc((size_t)k, sizeof(*queue));
    if (!queue) { free(out->items); out->items = NULL; return ALGOLENS_ERR_ALLOC; }
    size_t head = 0, size = 0;
    for (size_t right = 0; right < length; ++right) {
        if (size && right - queue[head] >= (size_t)k) {
            head = (head + 1) % (size_t)k;
            --size;
        }
        if (values[right] < 0) {
            queue[(head + size) % (size_t)k] = right;
            ++size;
        }
        if (right + 1 >= (size_t)k) out->items[out->count++] = size ? values[queue[head]] : 0;
    }
    free(queue);
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const int values[] = {1, -2, 3, -4, 5};
    algolens_window_result result;
    if (algolens_first_negative_in_window(values, sizeof(values) / sizeof(values[0]), 2, &result) != ALGOLENS_OK) return 1;
    for (size_t j = 0; j < result.count; ++j) printf("%d ", result.items[j]);
    puts("");
    free(result.items);
    return 0;
}
#endif
