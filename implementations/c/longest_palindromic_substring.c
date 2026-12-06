#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

static void expand_around_center(const char *text, size_t text_len, size_t left_in, size_t right_in, size_t *best_start, size_t *best_len) {
    size_t left = left_in;
    size_t right = right_in;
    while (right < text_len && text[left] == text[right]) {
        size_t current_len = right - left + 1;
        if (current_len > *best_len) {
            *best_len = current_len;
            *best_start = left;
        }
        if (left == 0) break;
        --left;
        ++right;
    }
}

algolens_status_t algolens_longest_palindromic_substring(const char *text, size_t text_len, algolens_palindrome_result_t *out) {
    if (!out || (!text && text_len)) return ALGOLENS_ERR_NULL;
    *out = (algolens_palindrome_result_t){0, 0, 0, 0};
    if (text_len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;

    for (size_t i = 0; i < text_len; ++i) {
        unsigned char ch = (unsigned char)text[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }

    if (text_len == 0) return ALGOLENS_OK;

    size_t best_start = 0;
    size_t best_len = 1;
    for (size_t center = 0; center < text_len; ++center) {
        expand_around_center(text, text_len, center, center, &best_start, &best_len);
        if (center + 1 < text_len) {
            expand_around_center(text, text_len, center, center + 1, &best_start, &best_len);
        }
    }

    out->found = 1;
    out->start = best_start;
    out->end = best_start + best_len;
    out->length = best_len;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char text[] = "cbbd";
    algolens_palindrome_result_t res;
    if (algolens_longest_palindromic_substring(text, sizeof(text) - 1, &res) != ALGOLENS_OK) return 1;
    printf("%zu %zu %zu\n", res.start, res.end, res.length);
    return 0;
}
#endif
