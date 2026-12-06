#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stddef.h>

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

algolens_status_t algolens_string_anagram_checking(const char *first, size_t first_len, const char *second, size_t second_len, int *out_is_anagram) {
    if (!out_is_anagram) return ALGOLENS_ERR_NULL;
    *out_is_anagram = 0;
    algolens_status_t st = validate_ascii_pair(first, first_len, second, second_len);
    if (st != ALGOLENS_OK) return st;

    if (first_len != second_len) return ALGOLENS_OK;

    int counts[128] = {0};
    for (size_t i = 0; i < first_len; ++i) {
        ++counts[(unsigned char)first[i]];
        --counts[(unsigned char)second[i]];
    }
    for (size_t c = 32; c <= 126; ++c) {
        if (counts[c] != 0) return ALGOLENS_OK;
    }

    *out_is_anagram = 1;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char a[] = "listen";
    const char b[] = "silent";
    int ok = 0;
    if (algolens_string_anagram_checking(a, sizeof(a) - 1, b, sizeof(b) - 1, &ok) != ALGOLENS_OK) return 1;
    printf("%d\n", ok);
    return 0;
}
#endif
