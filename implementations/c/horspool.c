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

algolens_status_t algolens_horspool(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out) {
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

    size_t shift[128];
    for (size_t i = 0; i < 128; ++i) shift[i] = pattern_len;
    for (size_t i = 0; i + 1 < pattern_len; ++i) {
        shift[(unsigned char)pattern[i]] = pattern_len - 1 - i;
    }

    size_t max_matches = text_len - pattern_len + 1;
    if (max_matches > SIZE_MAX / sizeof(int)) return ALGOLENS_ERR_OVERFLOW;
    int *matches = (int *)malloc(max_matches * sizeof(int));
    if (!matches) return ALGOLENS_ERR_ALLOC;

    size_t count = 0;
    size_t s = 0;
    while (s <= text_len - pattern_len) {
        size_t j = pattern_len;
        while (j > 0 && pattern[j - 1] == text[s + j - 1]) {
            --j;
        }
        if (j == 0) {
            matches[count++] = (int)s;
        }
        s += shift[(unsigned char)text[s + pattern_len - 1]];
    }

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
    const char text[] = "TRUSTHARDTOOTHBRUSHES";
    const char pattern[] = "TOOTH";
    algolens_int_array_t res;
    if (algolens_horspool(text, sizeof(text) - 1, pattern, sizeof(pattern) - 1, &res) != ALGOLENS_OK) return 1;
    for (size_t i = 0; i < res.len; ++i) printf("%d ", res.data[i]);
    puts("");
    free(res.data);
    return 0;
}
#endif
