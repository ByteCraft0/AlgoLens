#include "../../libraries/c/include/algolens/strings.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_longest_common_prefix(const char *const *strings, size_t count, algolens_string_result_t *out) {
    if (!out || (count > 0 && !strings)) return ALGOLENS_ERR_NULL;
    out->data = NULL;
    out->len = 0;
    if (count > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;

    for (size_t i = 0; i < count; ++i) {
        if (!strings[i]) return ALGOLENS_ERR_NULL;
        size_t len = strlen(strings[i]);
        if (len > (size_t)INT_MAX) return ALGOLENS_ERR_OVERFLOW;
        for (size_t j = 0; j < len; ++j) {
            unsigned char ch = (unsigned char)strings[i][j];
            if (ch < 32 || ch > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
        }
    }

    if (count == 0) {
        out->data = (char *)calloc(1, 1);
        return out->data ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
    }

    size_t prefix_len = strlen(strings[0]);
    for (size_t i = 1; i < count && prefix_len > 0; ++i) {
        size_t j = 0;
        while (j < prefix_len && strings[i][j] != '\0' && strings[0][j] == strings[i][j]) {
            ++j;
        }
        prefix_len = j;
    }

    out->data = (char *)malloc(prefix_len + 1);
    if (!out->data) return ALGOLENS_ERR_ALLOC;
    if (prefix_len > 0) memcpy(out->data, strings[0], prefix_len);
    out->data[prefix_len] = '\0';
    out->len = prefix_len;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char *words[] = {"flower", "flow", "flight"};
    algolens_string_result_t res;
    if (algolens_longest_common_prefix(words, 3, &res) != ALGOLENS_OK) return 1;
    printf("%s\n", res.data);
    free(res.data);
    return 0;
}
#endif
