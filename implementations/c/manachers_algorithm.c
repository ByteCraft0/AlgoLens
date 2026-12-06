#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_manachers_algorithm(const char *text, size_t text_len, algolens_palindrome_result_t *out) {
    if (!out || (!text && text_len)) return ALGOLENS_ERR_NULL;
    *out = (algolens_palindrome_result_t){0, 0, 0, 0};
    if (text_len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;

    for (size_t i = 0; i < text_len; ++i) {
        unsigned char ch = (unsigned char)text[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }

    if (text_len == 0) return ALGOLENS_OK;

    if (text_len > (SIZE_MAX - 1) / 2) return ALGOLENS_ERR_OVERFLOW;
    size_t t_len = 2 * text_len + 1;
    if (t_len > SIZE_MAX / sizeof(int) || t_len > SIZE_MAX / sizeof(size_t)) return ALGOLENS_ERR_OVERFLOW;

    /* Collision-free transformed array: -1 at even positions, ASCII codes at odd positions. */
    int *t = (int *)malloc(t_len * sizeof(int));
    size_t *radius = (size_t *)calloc(t_len, sizeof(size_t));
    if (!t || !radius) {
        free(t);
        free(radius);
        return ALGOLENS_ERR_ALLOC;
    }

    for (size_t i = 0; i < text_len; ++i) {
        t[2 * i] = -1;
        t[2 * i + 1] = (unsigned char)text[i];
    }
    t[2 * text_len] = -1;

    size_t center = 0;
    size_t right = 0;
    size_t best_len = 0;
    size_t best_start = 0;

    for (size_t i = 0; i < t_len; ++i) {
        if (i < right) {
            size_t mirror = 2 * center - i;
            size_t rem = right - i;
            radius[i] = radius[mirror] < rem ? radius[mirror] : rem;
        }
        while (i > radius[i] && i + radius[i] + 1 < t_len &&
               t[i - radius[i] - 1] == t[i + radius[i] + 1]) {
            ++radius[i];
        }
        if (i + radius[i] > right) {
            center = i;
            right = i + radius[i];
        }
        if (radius[i] > best_len) {
            best_len = radius[i];
            best_start = (i - radius[i]) / 2;
        }
    }

    free(t);
    free(radius);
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
    const char text[] = "babad";
    algolens_palindrome_result_t res;
    if (algolens_manachers_algorithm(text, sizeof(text) - 1, &res) != ALGOLENS_OK) return 1;
    printf("%zu %zu %zu\n", res.start, res.end, res.length);
    return 0;
}
#endif
