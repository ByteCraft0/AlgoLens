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

algolens_status_t algolens_knuth_morris_pratt(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out) {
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

    if (pattern_len > SIZE_MAX / sizeof(size_t)) return ALGOLENS_ERR_OVERFLOW;
    size_t *lps = (size_t *)calloc(pattern_len, sizeof(size_t));
    if (!lps) return ALGOLENS_ERR_ALLOC;

    /* Build longest proper prefix-suffix (LPS) table. */
    size_t len = 0;
    for (size_t i = 1; i < pattern_len;) {
        if (pattern[i] == pattern[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[i++] = 0;
        }
    }

    size_t max_matches = text_len - pattern_len + 1;
    if (max_matches > SIZE_MAX / sizeof(int)) {
        free(lps);
        return ALGOLENS_ERR_OVERFLOW;
    }
    int *matches = (int *)malloc(max_matches * sizeof(int));
    if (!matches) {
        free(lps);
        return ALGOLENS_ERR_ALLOC;
    }

    size_t count = 0;
    size_t i = 0;
    size_t j = 0;
    while (i < text_len) {
        if (text[i] == pattern[j]) {
            ++i;
            ++j;
            if (j == pattern_len) {
                matches[count++] = (int)(i - j);
                j = lps[j - 1];
            }
        } else if (j > 0) {
            j = lps[j - 1];
        } else {
            ++i;
        }
    }

    free(lps);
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
    const char text[] = "ababcabcabababd";
    const char pattern[] = "ababd";
    algolens_int_array_t res;
    if (algolens_knuth_morris_pratt(text, sizeof(text) - 1, pattern, sizeof(pattern) - 1, &res) != ALGOLENS_OK) return 1;
    for (size_t i = 0; i < res.len; ++i) printf("%d ", res.data[i]);
    puts("");
    free(res.data);
    return 0;
}
#endif
