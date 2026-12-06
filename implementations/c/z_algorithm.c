#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

static algolens_status_t validate_ascii_pair(const char *text, size_t text_len, const char *pattern, size_t pattern_len) {
    if ((!text && text_len) || (!pattern && pattern_len)) return ALGOLENS_ERR_NULL;
    if (text_len > (size_t)INT_MAX || pattern_len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    for (size_t i = 0; i < text_len; ++i) {
        unsigned char ch = (unsigned char)text[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    for (size_t i = 0; i < pattern_len; ++i) {
        unsigned char ch = (unsigned char)pattern[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    return ALGOLENS_OK;
}

algolens_status_t algolens_z_algorithm(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out) {
    if (!out) return ALGOLENS_ERR_NULL;
    out->data = NULL;
    out->len = 0;
    algolens_status_t st = validate_ascii_pair(text, text_len, pattern, pattern_len);
    if (st != ALGOLENS_OK) return st;

    if (pattern_len == 0) {
        if (text_len + 1 > SIZE_MAX / sizeof(*out->data)) return ALGOLENS_ERR_OVERFLOW;
        out->data = (int *)malloc((text_len + 1) * sizeof(*out->data));
        if (!out->data) return ALGOLENS_ERR_ALLOC;
        for (size_t i = 0; i <= text_len; ++i) out->data[out->len++] = (int)i;
        return ALGOLENS_OK;
    }
    if (pattern_len > text_len) return ALGOLENS_OK;

    if (pattern_len > SIZE_MAX - text_len - 1) return ALGOLENS_ERR_OVERFLOW;
    size_t combined_len = pattern_len + 1 + text_len;
    if (combined_len > SIZE_MAX / sizeof(int) || combined_len > SIZE_MAX / sizeof(size_t)) return ALGOLENS_ERR_OVERFLOW;

    /* Use integer sentinel -1 as collision-free separator outside ASCII [32, 126]. */
    int *combined = (int *)malloc(combined_len * sizeof(int));
    size_t *z = (size_t *)calloc(combined_len, sizeof(size_t));
    if (!combined || !z) {
        free(combined);
        free(z);
        return ALGOLENS_ERR_ALLOC;
    }

    for (size_t i = 0; i < pattern_len; ++i) combined[i] = (unsigned char)pattern[i];
    combined[pattern_len] = -1;
    for (size_t i = 0; i < text_len; ++i) combined[pattern_len + 1 + i] = (unsigned char)text[i];

    size_t left = 0;
    size_t right = 0;
    for (size_t i = 1; i < combined_len; ++i) {
        if (i <= right) {
            size_t k = i - left;
            size_t rem = right - i + 1;
            z[i] = z[k] < rem ? z[k] : rem;
        }
        while (i + z[i] < combined_len && combined[z[i]] == combined[i + z[i]]) {
            ++z[i];
        }
        if (i + z[i] > 0 && i + z[i] - 1 > right) {
            left = i;
            right = i + z[i] - 1;
        }
    }

    size_t max_matches = text_len - pattern_len + 1;
    int *matches = (int *)malloc(max_matches * sizeof(int));
    if (!matches) {
        free(combined);
        free(z);
        return ALGOLENS_ERR_ALLOC;
    }

    size_t count = 0;
    for (size_t i = pattern_len + 1; i < combined_len; ++i) {
        if (z[i] == pattern_len) {
            matches[count++] = (int)(i - pattern_len - 1);
        }
    }

    free(combined);
    free(z);
    if (count == 0) {
        free(matches);
        return ALGOLENS_OK;
    }
    out->data = matches;
    out->len = count;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char text[] = "baabaa";
    const char pattern[] = "aab";
    algolens_int_array_t res;
    if (algolens_z_algorithm(text, sizeof(text) - 1, pattern, sizeof(pattern) - 1, &res) != ALGOLENS_OK) return 1;
    for (size_t i = 0; i < res.len; ++i) printf("%d ", res.data[i]);
    puts("");
    free(res.data);
    return 0;
}
#endif
