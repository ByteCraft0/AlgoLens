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

algolens_status_t algolens_boyer_moore(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out) {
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

    int m = (int)pattern_len;
    int n = (int)text_len;

    /* Bad-character table over ASCII [0..127]. */
    int bad_char[128];
    for (int i = 0; i < 128; ++i) bad_char[i] = -1;
    for (int i = 0; i < m; ++i) bad_char[(unsigned char)pattern[i]] = i;

    /* Good-suffix preprocessing (case 1 and case 2). */
    if ((size_t)(m + 1) > SIZE_MAX / sizeof(int)) return ALGOLENS_ERR_OVERFLOW;
    int *bpos = (int *)calloc((size_t)(m + 1), sizeof(int));
    int *shift = (int *)calloc((size_t)(m + 1), sizeof(int));
    if (!bpos || !shift) {
        free(bpos);
        free(shift);
        return ALGOLENS_ERR_ALLOC;
    }

    int i = m;
    int j = m + 1;
    bpos[i] = j;
    while (i > 0) {
        while (j <= m && pattern[i - 1] != pattern[j - 1]) {
            if (shift[j] == 0) shift[j] = j - i;
            j = bpos[j];
        }
        --i;
        --j;
        bpos[i] = j;
    }

    j = bpos[0];
    for (i = 0; i <= m; ++i) {
        if (shift[i] == 0) shift[i] = j;
        if (i == j) j = bpos[j];
    }

    size_t max_matches = text_len - pattern_len + 1;
    int *matches = (int *)malloc(max_matches * sizeof(int));
    if (!matches) {
        free(bpos);
        free(shift);
        return ALGOLENS_ERR_ALLOC;
    }

    size_t count = 0;
    int s = 0;
    while (s <= n - m) {
        int k = m - 1;
        while (k >= 0 && pattern[k] == text[s + k]) {
            --k;
        }
        if (k < 0) {
            matches[count++] = s;
            s += shift[0];
        } else {
            int bc_shift = k - bad_char[(unsigned char)text[s + k]];
            int gs_shift = shift[k + 1];
            s += (bc_shift > gs_shift) ? bc_shift : gs_shift;
        }
    }

    free(bpos);
    free(shift);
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
    const char text[] = "ABAAABCDABC";
    const char pattern[] = "ABC";
    algolens_int_array_t res;
    if (algolens_boyer_moore(text, sizeof(text) - 1, pattern, sizeof(pattern) - 1, &res) != ALGOLENS_OK) return 1;
    for (size_t i = 0; i < res.len; ++i) printf("%d ", res.data[i]);
    puts("");
    free(res.data);
    return 0;
}
#endif
