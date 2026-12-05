#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_find_all_anagrams(const char *source, size_t length, const char *pattern, size_t width, algolens_window_result *out) {
    if (!out || (!source && length) || (!pattern && width)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX || width > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    for (size_t index = 0; index < length; ++index) {
        if (source[index] < 32 || source[index] > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    for (size_t index = 0; index < width; ++index) {
        if (pattern[index] < 32 || pattern[index] > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    if (length + 1 > SIZE_MAX / sizeof(*out->items)) return ALGOLENS_ERR_OVERFLOW;
    out->items = calloc(length + 1, sizeof(*out->items));
    if (!out->items) return ALGOLENS_ERR_ALLOC;
    if (!width) {
        for (size_t index = 0; index <= length; ++index) out->items[out->count++] = (int)index;
        return ALGOLENS_OK;
    }
    int deficit[128] = {0};
    for (size_t index = 0; index < width; ++index) ++deficit[(unsigned char)pattern[index]];
    size_t missing = width, left = 0;
    for (size_t right = 0; right < length; ++right) {
        if (deficit[(unsigned char)source[right]]-- > 0) --missing;
        if (right + 1 - left == width) {
            if (!missing) {
                out->items[out->count++] = (int)left;
            }
            if (++deficit[(unsigned char)source[left++]] > 0) ++missing;
        }
    }
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char source[] = "abab";
    const char pattern[] = "ab";
    algolens_window_result result;
    if (algolens_find_all_anagrams(source, sizeof(source) - 1, pattern, sizeof(pattern) - 1, &result) != ALGOLENS_OK) return 1;
    for (size_t j = 0; j < result.count; ++j) printf("%d ", result.items[j]);
    puts("");
    free(result.items);
    return 0;
}
#endif
