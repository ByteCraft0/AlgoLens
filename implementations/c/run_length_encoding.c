#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_run_length_encoding(const char *text, size_t text_len, algolens_rle_result_t *out) {
    if (!out || (!text && text_len)) return ALGOLENS_ERR_NULL;
    *out = (algolens_rle_result_t){NULL, 0};
    if (text_len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;

    for (size_t i = 0; i < text_len; ++i) {
        unsigned char ch = (unsigned char)text[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }

    if (text_len == 0) return ALGOLENS_OK;
    if (text_len > SIZE_MAX / sizeof(algolens_rle_run_t)) return ALGOLENS_ERR_OVERFLOW;

    algolens_rle_run_t *runs = (algolens_rle_run_t *)malloc(text_len * sizeof(algolens_rle_run_t));
    if (!runs) return ALGOLENS_ERR_ALLOC;

    size_t run_count = 0;
    size_t i = 0;
    while (i < text_len) {
        char ch = text[i];
        size_t len = 1;
        while (i + len < text_len && text[i + len] == ch) {
            ++len;
        }
        runs[run_count].ch = ch;
        runs[run_count].count = len;
        ++run_count;
        i += len;
    }

    out->runs = runs;
    out->count = run_count;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char text[] = "aaab11";
    algolens_rle_result_t res;
    if (algolens_run_length_encoding(text, sizeof(text) - 1, &res) != ALGOLENS_OK) return 1;
    for (size_t i = 0; i < res.count; ++i) printf("(%c:%zu) ", res.runs[i].ch, res.runs[i].count);
    puts("");
    free(res.runs);
    return 0;
}
#endif
