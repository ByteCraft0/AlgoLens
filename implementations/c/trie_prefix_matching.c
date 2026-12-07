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

static int valid_lowercase(const char *w, int allow_empty) {
    if (!w) return 0;
    if (w[0] == '\0') return allow_empty;
    for (size_t i = 0; w[i]; ++i) {
        if (w[i] < 'a' || w[i] > 'z') return 0;
    }
    return 1;
}

static void collect_words(const TrieNode *node, char *buf, size_t depth, size_t max_depth, algolens_th_result_t *out, size_t *cap, int *alloc_err) {
    if (*alloc_err || !node) return;
    if (node->is_terminal) {
        buf[depth] = '\0';
        if (out->word_count >= *cap) {
            size_t new_cap = (*cap == 0) ? 8 : (*cap * 2);
            char **tmp = (char **)realloc(out->words, new_cap * sizeof(char *));
            if (!tmp) { *alloc_err = 1; return; }
            out->words = tmp;
            *cap = new_cap;
        }
        char *copy = (char *)malloc(depth + 1);
        if (!copy) { *alloc_err = 1; return; }
        memcpy(copy, buf, depth + 1);
        out->words[out->word_count++] = copy;
    }
    if (depth + 1 >= max_depth) return;
    for (int i = 0; i < 26; ++i) {
        if (node->children[i]) {
            buf[depth] = (char)('a' + i);
            collect_words(node->children[i], buf, depth + 1, max_depth, out, cap, alloc_err);
        }
    }
}

algolens_status_t algolens_trie_prefix_matching(
    const char *const *words, size_t word_count, const char *prefix, algolens_th_result_t *out) {
    if (!out || !prefix || (word_count > 0 && !words)) return ALGOLENS_ERR_NULL;
    memset(out, 0, sizeof(*out));
    out->last_op_ok = 1;
    if (!valid_lowercase(prefix, 1)) return ALGOLENS_ERR_INVALID_DOMAIN;

    TrieNode *root = (TrieNode *)calloc(1, sizeof(TrieNode));
    if (!root) return ALGOLENS_ERR_ALLOC;

    size_t max_len = strlen(prefix);
    for (size_t i = 0; i < word_count; ++i) {
        if (!valid_lowercase(words[i], 0)) { trie_free(root); return ALGOLENS_ERR_INVALID_DOMAIN; }
        size_t wlen = strlen(words[i]);
        if (wlen > max_len) max_len = wlen;
        TrieNode *curr = root;
        for (size_t j = 0; j < wlen; ++j) {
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
    for (size_t j = 0; prefix[j]; ++j) {
        int idx = prefix[j] - 'a';
        if (!curr->children[idx]) { curr = NULL; break; }
        curr = curr->children[idx];
    }

    if (curr) {
        char *buf = (char *)malloc(max_len + 2);
        if (!buf) { trie_free(root); return ALGOLENS_ERR_ALLOC; }
        size_t plen = strlen(prefix);
        memcpy(buf, prefix, plen);
        size_t cap = 0;
        int alloc_err = 0;
        collect_words(curr, buf, plen, max_len + 2, out, &cap, &alloc_err);
        free(buf);
        if (alloc_err) { algolens_th_result_free(out); trie_free(root); return ALGOLENS_ERR_ALLOC; }
        out->found = (out->word_count > 0) ? 1 : 0;
    }

    trie_free(root);
    return ALGOLENS_OK;
}
