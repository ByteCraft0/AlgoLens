#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

typedef struct entry {
    int key;
    size_t count;
    struct entry *next;
} entry;

static int adjust(entry **table, size_t capacity, int key, int delta, size_t *distinct) {
    size_t bucket = ((uint32_t)key * UINT32_C(2654435761)) % capacity;
    entry **slot = &table[bucket];
    while (*slot && (*slot)->key != key) slot = &(*slot)->next;
    if (!*slot) {
        entry *fresh = calloc(1, sizeof(*fresh));
        if (!fresh) return 0;
        fresh->key = key;
        *slot = fresh;
        ++*distinct;
    }
    if (delta > 0) ++(*slot)->count;
    else if (--(*slot)->count == 0) {
        entry *expired = *slot;
        *slot = expired->next;
        free(expired);
        --*distinct;
    }
    return 1;
}

algolens_status_t algolens_count_distinct_in_window(const int *values, size_t length, int k, algolens_window_result *out) {
    if (!out || (!values && length)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    if (k < 1 || (size_t)k > length) return ALGOLENS_ERR_INVALID_DOMAIN;
    if (length > SIZE_MAX / sizeof(*out->items)) return ALGOLENS_ERR_OVERFLOW;
    out->items = calloc(length ? length : 1, sizeof(*out->items));
    if (!out->items) return ALGOLENS_ERR_ALLOC;
    size_t capacity = (size_t)k;
    entry **table = calloc(capacity, sizeof(*table));
    if (!table) { free(out->items); out->items = NULL; return ALGOLENS_ERR_ALLOC; }
    size_t distinct = 0;
    algolens_status_t status = ALGOLENS_OK;
    for (size_t right = 0; right < length; ++right) {
        if (!adjust(table, capacity, values[right], 1, &distinct)) { status = ALGOLENS_ERR_ALLOC; break; }
        if (right >= capacity) adjust(table, capacity, values[right - capacity], -1, &distinct);
        if (right + 1 >= capacity) out->items[out->count++] = (int)distinct;
    }
    for (size_t bucket = 0; bucket < capacity; ++bucket) {
        while (table[bucket]) {
            entry *expired = table[bucket];
            table[bucket] = expired->next;
            free(expired);
        }
    }
    free(table);
    if (status != ALGOLENS_OK) { free(out->items); *out = (algolens_window_result){0}; return status; }
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const int values[] = {1, 2, 1, 3, 3};
    algolens_window_result result;
    if (algolens_count_distinct_in_window(values, sizeof(values) / sizeof(values[0]), 3, &result) != ALGOLENS_OK) return 1;
    for (size_t j = 0; j < result.count; ++j) printf("%d ", result.items[j]);
    puts("");
    free(result.items);
    return 0;
}
#endif
