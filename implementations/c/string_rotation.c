#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

static algolens_status_t validate_ascii_pair(const char *first, size_t first_len, const char *second, size_t second_len) {
    if ((!first && first_len) || (!second && second_len)) return ALGOLENS_ERR_NULL;
    if (first_len > (size_t)INT_MAX || second_len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    for (size_t i = 0; i < first_len; ++i) {
        unsigned char ch = (unsigned char)first[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    for (size_t i = 0; i < second_len; ++i) {
        unsigned char ch = (unsigned char)second[i];
        if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    return ALGOLENS_OK;
}

algolens_status_t algolens_string_rotation(const char *first, size_t first_len, const char *second, size_t second_len, int *out_is_rotation) {
    if (!out_is_rotation) return ALGOLENS_ERR_NULL;
    *out_is_rotation = 0;
    algolens_status_t st = validate_ascii_pair(first, first_len, second, second_len);
    if (st != ALGOLENS_OK) return st;

    if (first_len != second_len) return ALGOLENS_OK;
    if (first_len == 0) {
        *out_is_rotation = 1;
        return ALGOLENS_OK;
    }

    if (second_len > SIZE_MAX / sizeof(size_t)) return ALGOLENS_ERR_OVERFLOW;
    size_t *lps = (size_t *)calloc(second_len, sizeof(size_t));
    if (!lps) return ALGOLENS_ERR_ALLOC;

    size_t len = 0;
    for (size_t i = 1; i < second_len;) {
        if (second[i] == second[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[i++] = 0;
        }
    }

    /* Search second in virtual doubled first (first[i % first_len]) in O(n) time. */
    size_t i = 0;
    size_t j = 0;
    size_t total = 2 * first_len;
    while (i < total) {
        char tc = first[i % first_len];
        if (tc == second[j]) {
            ++i;
            ++j;
            if (j == second_len) {
                *out_is_rotation = 1;
                break;
            }
        } else if (j > 0) {
            j = lps[j - 1];
        } else {
            ++i;
        }
    }

    free(lps);
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char a[] = "waterbottle";
    const char b[] = "erbottlewat";
    int ok = 0;
    if (algolens_string_rotation(a, sizeof(a) - 1, b, sizeof(b) - 1, &ok) != ALGOLENS_OK) return 1;
    printf("%d\n", ok);
    return 0;
}
#endif
