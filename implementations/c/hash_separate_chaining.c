#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

typedef struct HashChainNode {
    int key;
    struct HashChainNode *next;
} HashChainNode;

static size_t hash_bucket(int key, size_t capacity) {
    int64_t m = (int64_t)capacity;
    int64_t r = ((int64_t)key % m + m) % m;
    return (size_t)r;
}

algolens_status_t algolens_hash_separate_chaining(
    size_t capacity, const algolens_th_op_t *ops, size_t op_count, algolens_th_result_t *out) {
    if (!out || (op_count > 0 && !ops)) return ALGOLENS_ERR_NULL;
    if (capacity == 0 || capacity > 1000000u) return ALGOLENS_ERR_INVALID_ARG;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    HashChainNode **buckets = (HashChainNode **)calloc(capacity, sizeof(HashChainNode *));
    if (!buckets) return ALGOLENS_ERR_ALLOC;

    size_t count = 0;
    for (size_t i = 0; i < op_count; ++i) {
        int key = ops[i].value;
        size_t b = hash_bucket(key, capacity);
        if (ops[i].kind == ALGOLENS_TH_OP_INSERT) {
            int dup = 0;
            for (HashChainNode *p = buckets[b]; p; p = p->next) {
                if (p->key == key) { dup = 1; break; }
            }
            if (dup) { out->last_op_ok = 0; continue; }
            HashChainNode *node = (HashChainNode *)malloc(sizeof(HashChainNode));
            if (!node) {
                for (size_t j = 0; j < capacity; ++j) {
                    HashChainNode *c = buckets[j];
                    while (c) { HashChainNode *nx = c->next; free(c); c = nx; }
                }
                free(buckets);
                return ALGOLENS_ERR_ALLOC;
            }
            node->key = key;
            node->next = buckets[b];
            buckets[b] = node;
            count++;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_SEARCH) {
            int found = 0;
            for (HashChainNode *p = buckets[b]; p; p = p->next) {
                if (p->key == key) { found = 1; break; }
            }
            out->found = found;
            out->last_op_ok = 1;
        } else if (ops[i].kind == ALGOLENS_TH_OP_DELETE) {
            HashChainNode *curr = buckets[b], *prev = NULL;
            int deleted = 0;
            while (curr) {
                if (curr->key == key) {
                    if (prev) prev->next = curr->next;
                    else buckets[b] = curr->next;
                    free(curr);
                    count--;
                    deleted = 1;
                    break;
                }
                prev = curr;
                curr = curr->next;
            }
            out->last_op_ok = deleted;
        }
    }

    out->last_value = (int)count;
    for (size_t j = 0; j < capacity; ++j) {
        HashChainNode *c = buckets[j];
        while (c) { HashChainNode *nx = c->next; free(c); c = nx; }
    }
    free(buckets);
    return ALGOLENS_OK;
}
