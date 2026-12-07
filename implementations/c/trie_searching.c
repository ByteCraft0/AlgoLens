#include "../../libraries/c/include/algolens/trees_hashing.h"
#include <stdlib.h>
#include <string.h>

typedef struct TrieNode {
    struct TrieNode *children[26];
    int is_terminal;
} TrieNode;

static void trie_free(TrieNode *root) {
    if (!root) return;
    for (int i = 0; i < 26; ++i) trie_free(root->children[i]);
    free(root);
}

static int valid_lowercase(const char *w) {
    if (!w || w[0] == '\0') return 0;
    for (size_t i = 0; w[i]; ++i) {
        if (w[i] < 'a' || w[i] > 'z') return 0;
    }
    return 1;
}

algolens_status_t algolens_trie_searching(
    const char *const *words, size_t word_count, const char *query, algolens_th_result_t *out) {
    if (!out || !query || (word_count > 0 && !words)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;

    if (!valid_lowercase(query)) return ALGOLENS_ERR_INVALID_DOMAIN;

    TrieNode *root = (TrieNode *)calloc(1, sizeof(TrieNode));
    if (!root) return ALGOLENS_ERR_ALLOC;

    for (size_t i = 0; i < word_count; ++i) {
        if (!valid_lowercase(words[i])) { trie_free(root); return ALGOLENS_ERR_INVALID_DOMAIN; }
        TrieNode *curr = root;
        for (size_t j = 0; words[i][j]; ++j) {
            int idx = words[i][j] - 'a';
            if (!curr->children[idx]) {
                curr->children[idx] = (TrieNode *)calloc(1, sizeof(TrieNode));
                if (!curr->children[idx]) { trie_free(root); return ALGOLENS_ERR_ALLOC; }
            }
            curr = curr->children[idx];
        }
        curr->is_terminal = 1;
    }

    const TrieNode *curr = root;
    for (size_t j = 0; query[j]; ++j) {
        int idx = query[j] - 'a';
        if (!curr->children[idx]) { curr = NULL; break; }
        curr = curr->children[idx];
    }
    out->found = (curr != NULL && curr->is_terminal) ? 1 : 0;
    trie_free(root);
    return ALGOLENS_OK;
}
