#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

static size_t largest_count(const int counts[128]) {
    int largest = 0;
    for (int index = 32; index <= 126; ++index) {
        if (counts[index] > largest) largest = counts[index];
    }
    return (size_t)largest;
}

algolens_status_t algolens_longest_repeating_character_replacement(const char *source, size_t length, int k, algolens_window_result *out) {
    if (!out || (!source && length)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    if (k < 0) return ALGOLENS_ERR_INVALID_DOMAIN;
    for (size_t index = 0; index < length; ++index) {
        if (source[index] < 32 || source[index] > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    size_t left = 0;
    int counts[128] = {0};
    out->found = 1;
    for (size_t right = 0; right < length; ++right) {
        ++counts[(unsigned char)source[right]];
        while (right + 1 - left - largest_count(counts) > (size_t)k) {
            --counts[(unsigned char)source[left++]];
        }
        if (right + 1 - left > out->end - out->start) {
            out->found = 1; out->start = left; out->end = right + 1;
        }
    }
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char source[] = "AABABBA";
    algolens_window_result result;
    if (algolens_longest_repeating_character_replacement(source, sizeof(source) - 1, 1, &result) != ALGOLENS_OK) return 1;
    if (result.found) printf("window = [%lu, %lu)\n", (unsigned long)result.start, (unsigned long)result.end);
    else puts("No window");
    free(result.items);
    return 0;
}
#endif
