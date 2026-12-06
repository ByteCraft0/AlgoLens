#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_string_periodicity(const char *text, size_t text_len, algolens_periodicity_result_t *out) {
    if (!out || (!text && text_len)) return ALGOLENS_ERR_NULL;
    *out = (algolens_periodicity_result_t){0, 0, 0, NULL, 0};
    if (text_len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;

    for (size_t i = 0; i < text_len; ++i) {
        unsigned char ch = (unsigned char)text[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }

    if (text_len == 0) {
        out->unit = (char *)calloc(1, 1);
        return out->unit ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
    }

    if (text_len > SIZE_MAX / sizeof(size_t)) return ALGOLENS_ERR_OVERFLOW;
    size_t *lps = (size_t *)calloc(text_len, sizeof(size_t));
    if (!lps) return ALGOLENS_ERR_ALLOC;

    size_t len = 0;
    for (size_t i = 1; i < text_len;) {
        if (text[i] == text[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[i++] = 0;
        }
    }

    size_t longest_border = lps[text_len - 1];
    size_t candidate = text_len - longest_border;
    free(lps);

    if (longest_border > 0 && text_len % candidate == 0) {
        out->is_periodic = 1;
        out->period = candidate;
        out->repetitions = text_len / candidate;
    } else {
        out->is_periodic = 0;
        out->period = text_len;
        out->repetitions = 1;
    }

    out->unit = (char *)malloc(out->period + 1);
    if (!out->unit) return ALGOLENS_ERR_ALLOC;
    memcpy(out->unit, text, out->period);
    out->unit[out->period] = '\0';
    out->unit_len = out->period;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char text[] = "ababab";
    algolens_periodicity_result_t res;
    if (algolens_string_periodicity(text, sizeof(text) - 1, &res) != ALGOLENS_OK) return 1;
    printf("%d %zu %zu %s\n", res.is_periodic, res.period, res.repetitions, res.unit);
    free(res.unit);
    return 0;
}
#endif
