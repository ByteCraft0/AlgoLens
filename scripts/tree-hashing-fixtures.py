#!/usr/bin/env python3
"""
Shared Deterministic Phase 04 (Trees & Hashing) Fixture Generator.
Generates equivalent 50-case verification harnesses for C99, C++17, Python 3, JavaScript ESM, and Java 17.
Usage:
  python scripts/tree-hashing-fixtures.py <c|cpp|python|javascript|java> <output_path> [--educational]
"""

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent


def emit_c(educational: bool) -> str:
    inc = str((REPO_ROOT / "libraries" / "c" / "include").resolve()).replace("\\", "/")
    return f'''#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "{inc}/algolens/trees_hashing.h"

static int g_cases = 0;
static void chk(int cond, const char *msg) {{
    if (!cond) {{
        fprintf(stderr, "C_TH_FAIL: %s\\n", msg);
        exit(1);
    }}
    g_cases++;
}}

static int eq_arr(const int *a, size_t alen, const int *b, size_t blen) {{
    if (alen != blen) return 0;
    for (size_t i = 0; i < alen; ++i) {{
        if (a[i] != b[i]) return 0;
    }}
    return 1;
}}

int main(void) {{
    algolens_th_result_t r;

    /* 1-10: Binary Trees (duplicates, empty, single, skewed, height, diameter) */
    int td[] = {{10, 20, 20, 30, 40, 0, 50}};
    unsigned char nd[] = {{0, 0, 0, 0, 0, 1, 0}};
    int exp_pre[] = {{10, 20, 30, 40, 20, 50}};
    int exp_in[]  = {{30, 20, 40, 10, 20, 50}};
    int exp_post[] = {{30, 40, 20, 50, 20, 10}};
    int exp_lvl[] = {{10, 20, 20, 30, 40, 50}};
    chk(algolens_binary_tree_preorder(td, nd, 7, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_pre, 6), "bt pre dup"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_preorder(NULL, NULL, 0, &r) == ALGOLENS_OK && r.len == 0, "bt pre empty"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_inorder(td, nd, 7, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_in, 6), "bt in dup"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_postorder(td, nd, 7, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_post, 6), "bt post dup"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_level_order(td, nd, 7, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_lvl, 6), "bt lvl dup"); algolens_th_result_free(&r);

    int lskew[] = {{1, 2, 0, 3, 0, 4}};
    unsigned char nlskew[] = {{0, 0, 1, 0, 1, 0}};
    int exp_lskew[] = {{1, 2, 3, 4}};
    chk(algolens_binary_tree_preorder(lskew, nlskew, 6, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_lskew, 4), "bt lskew"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_height(NULL, NULL, 0, &r) == ALGOLENS_OK && r.last_value == -1, "bt h empty"); algolens_th_result_free(&r);
    int single[] = {{42}};
    chk(algolens_binary_tree_height(single, NULL, 1, &r) == ALGOLENS_OK && r.last_value == 0, "bt h single"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_height(lskew, nlskew, 6, &r) == ALGOLENS_OK && r.last_value == 3, "bt h lskew"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_diameter(td, nd, 7, &r) == ALGOLENS_OK && r.last_value == 4, "bt diam"); algolens_th_result_free(&r);

    /* 11-20: BST Insertion, Deletion (0/1/2 children), Search, Validation */
    int bst_i[] = {{50, 30, 70, 20, 40, 60, 80}};
    algolens_th_op_t bst_ins_dup[] = {{{{ALGOLENS_TH_OP_INSERT, 40, 0}}}};
    chk(algolens_bst_insertion(bst_i, 7, bst_ins_dup, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0 && r.len == 7, "bst dup"); algolens_th_result_free(&r);
    algolens_th_op_t bst_ins_b[] = {{{{ALGOLENS_TH_OP_INSERT, INT32_MIN, 0}}, {{ALGOLENS_TH_OP_INSERT, INT32_MAX, 0}}}};
    chk(algolens_bst_insertion(NULL, 0, bst_ins_b, 2, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == INT32_MIN && r.values[1] == INT32_MAX, "bst int32"); algolens_th_result_free(&r);

    algolens_th_op_t bst_del0[] = {{{{ALGOLENS_TH_OP_DELETE, 20, 0}}}};
    chk(algolens_bst_deletion(bst_i, 7, bst_del0, 1, &r) == ALGOLENS_OK && r.last_op_ok == 1 && r.len == 6, "bst del leaf"); algolens_th_result_free(&r);
    int bst_1c[] = {{50, 30, 20}};
    algolens_th_op_t bst_del1[] = {{{{ALGOLENS_TH_OP_DELETE, 30, 0}}}};
    chk(algolens_bst_deletion(bst_1c, 3, bst_del1, 1, &r) == ALGOLENS_OK && r.last_op_ok == 1 && r.len == 2 && r.values[0] == 20, "bst del 1c"); algolens_th_result_free(&r);
    algolens_th_op_t bst_del2[] = {{{{ALGOLENS_TH_OP_DELETE, 50, 0}}}};
    chk(algolens_bst_deletion(bst_i, 7, bst_del2, 1, &r) == ALGOLENS_OK && r.last_op_ok == 1 && r.len == 6, "bst del root 2c"); algolens_th_result_free(&r);
    algolens_th_op_t bst_delm[] = {{{{ALGOLENS_TH_OP_DELETE, 99, 0}}}};
    chk(algolens_bst_deletion(bst_i, 7, bst_delm, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "bst del miss"); algolens_th_result_free(&r);

    chk(algolens_bst_searching(bst_i, 7, 60, &r) == ALGOLENS_OK && r.found == 1, "bst search hit"); algolens_th_result_free(&r);
    chk(algolens_bst_searching(bst_i, 7, 99, &r) == ALGOLENS_OK && r.found == 0, "bst search miss"); algolens_th_result_free(&r);
    int bad_bst[] = {{50, 30, 70, 20, 55}};
    chk(algolens_bst_validation(bad_bst, NULL, 5, &r) == ALGOLENS_OK && r.found == 0, "bst val deep"); algolens_th_result_free(&r);
    int good_bst[] = {{50, 30, 70, 20, 40}};
    chk(algolens_bst_validation(good_bst, NULL, 5, &r) == ALGOLENS_OK && r.found == 1, "bst val ok"); algolens_th_result_free(&r);

    /* 21-27: AVL (LL, RR, LR, RL, cascading delete) + Red-Black */
    int exp_123[] = {{10, 20, 30}};
    int ll[] = {{30, 20, 10}}, rr[] = {{10, 20, 30}}, lr[] = {{30, 10, 20}}, rl[] = {{10, 30, 20}};
    chk(algolens_avl_tree_insertion(ll, 3, NULL, 0, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_123, 3) && r.last_value == 1, "avl ll"); algolens_th_result_free(&r);
    chk(algolens_avl_tree_insertion(rr, 3, NULL, 0, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_123, 3) && r.last_value == 1, "avl rr"); algolens_th_result_free(&r);
    chk(algolens_avl_tree_insertion(lr, 3, NULL, 0, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_123, 3) && r.last_value == 1, "avl lr"); algolens_th_result_free(&r);
    chk(algolens_avl_tree_insertion(rl, 3, NULL, 0, &r) == ALGOLENS_OK && eq_arr(r.values, r.len, exp_123, 3) && r.last_value == 1, "avl rl"); algolens_th_result_free(&r);

    int avl_c[] = {{50, 25, 75, 10, 30, 60, 80, 5}};
    algolens_th_op_t avl_dops[] = {{{{ALGOLENS_TH_OP_DELETE, 80, 0}}, {{ALGOLENS_TH_OP_DELETE, 75, 0}}}};
    chk(algolens_avl_tree_deletion(avl_c, 8, avl_dops, 2, &r) == ALGOLENS_OK && r.len == 6 && r.last_value <= 2, "avl cascade"); algolens_th_result_free(&r);

    int rb_i[] = {{10, 20, 30, 15, 25, 5, 1, 50, 40, 60}};
    algolens_th_op_t rb_ops[] = {{{{ALGOLENS_TH_OP_INSERT, 35, 0}}}};
    chk(algolens_red_black_tree_insertion(rb_i, 10, rb_ops, 1, &r) == ALGOLENS_OK && r.len == 11 && r.last_op_ok == 1, "rb ins"); algolens_th_result_free(&r);
    algolens_th_op_t rb_dup[] = {{{{ALGOLENS_TH_OP_INSERT, 25, 0}}}};
    chk(algolens_red_black_tree_insertion(rb_i, 10, rb_dup, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "rb dup"); algolens_th_result_free(&r);

    /* 28-33: Heaps & Priority Queue */
    int hi[] = {{15, -3, 7, -3, 20}};
    algolens_th_op_t h_ext[] = {{{{ALGOLENS_TH_OP_EXTRACT, 0, 0}}, {{ALGOLENS_TH_OP_EXTRACT, 0, 0}}}};
    chk(algolens_min_heap(hi, 5, h_ext, 2, &r) == ALGOLENS_OK && r.last_value == -3 && r.len == 3, "minh dups"); algolens_th_result_free(&r);
    algolens_th_op_t h_emp[] = {{{{ALGOLENS_TH_OP_EXTRACT, 0, 0}}}};
    chk(algolens_min_heap(NULL, 0, h_emp, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "minh empty"); algolens_th_result_free(&r);
    chk(algolens_max_heap(hi, 5, h_ext, 2, &r) == ALGOLENS_OK && r.last_value == 15 && r.len == 3, "maxh dups"); algolens_th_result_free(&r);
    chk(algolens_max_heap(NULL, 0, h_emp, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "maxh empty"); algolens_th_result_free(&r);

    algolens_th_op_t pq_ops[] = {{
        {{ALGOLENS_TH_OP_INSERT, 101, 2}}, {{ALGOLENS_TH_OP_INSERT, 102, 1}},
        {{ALGOLENS_TH_OP_INSERT, 103, 2}}, {{ALGOLENS_TH_OP_INSERT, 104, 2}},
        {{ALGOLENS_TH_OP_EXTRACT, 0, 0}}, {{ALGOLENS_TH_OP_EXTRACT, 0, 0}}
    }};
    chk(algolens_priority_queue(pq_ops, 6, &r) == ALGOLENS_OK && r.last_value == 101, "pq fifo"); algolens_th_result_free(&r);
    chk(algolens_priority_queue(h_emp, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "pq empty"); algolens_th_result_free(&r);

    /* 34-38: Tries */
    const char *words[] = {{"cat", "car", "cart", "dog", "cat"}};
    chk(algolens_trie_insertion(words, 5, &r) == ALGOLENS_OK && r.last_value == 4, "trie ins"); algolens_th_result_free(&r);
    chk(algolens_trie_searching(words, 5, "ca", &r) == ALGOLENS_OK && r.found == 0, "trie exact vs pref"); algolens_th_result_free(&r);
    chk(algolens_trie_searching(words, 5, "car", &r) == ALGOLENS_OK && r.found == 1, "trie exact hit"); algolens_th_result_free(&r);
    chk(algolens_trie_prefix_matching(words, 5, "ca", &r) == ALGOLENS_OK && r.word_count == 3 && strcmp(r.words[0], "car") == 0 && strcmp(r.words[2], "cat") == 0, "trie pref ca"); algolens_th_result_free(&r);
    chk(algolens_trie_prefix_matching(words, 5, "", &r) == ALGOLENS_OK && r.word_count == 4, "trie pref empty"); algolens_th_result_free(&r);

    /* 39-42: Segment Tree & Fenwick Tree */
    int rqi[] = {{2, 5, -1, 4, 9, 3}};
    algolens_th_op_t seg_ops[] = {{{{ALGOLENS_TH_OP_RANGE_QUERY, 1, 4}}, {{ALGOLENS_TH_OP_POINT_UPDATE, 2, 10}}, {{ALGOLENS_TH_OP_RANGE_QUERY, 0, 5}}}};
    chk(algolens_segment_tree(rqi, 6, seg_ops, 3, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 17 && r.values[1] == 33, "seg ok"); algolens_th_result_free(&r);
    algolens_th_op_t seg_bad[] = {{{{ALGOLENS_TH_OP_RANGE_QUERY, 2, 1}}}};
    chk(algolens_segment_tree(rqi, 6, seg_bad, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "seg bad"); algolens_th_result_free(&r);

    algolens_th_op_t bit_ops[] = {{{{ALGOLENS_TH_OP_PREFIX_QUERY, 3, 0}}, {{ALGOLENS_TH_OP_RANGE_QUERY, 1, 4}}, {{ALGOLENS_TH_OP_POINT_UPDATE, 2, 11}}, {{ALGOLENS_TH_OP_RANGE_QUERY, 0, 5}}}};
    chk(algolens_fenwick_tree(rqi, 6, bit_ops, 4, &r) == ALGOLENS_OK && r.len == 3 && r.values[0] == 10 && r.values[1] == 17 && r.values[2] == 33, "bit ok"); algolens_th_result_free(&r);
    algolens_th_op_t bit_bad[] = {{{{ALGOLENS_TH_OP_PREFIX_QUERY, -1, 0}}}};
    chk(algolens_fenwick_tree(rqi, 6, bit_bad, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0, "bit bad"); algolens_th_result_free(&r);

    /* 43-50: Hashing (Negative keys, collisions, tombstone reuse, full table, quadratic probe exhaustion, double hashing) */
    algolens_th_op_t h_tomb[] = {{
        {{ALGOLENS_TH_OP_INSERT, -5, 0}}, {{ALGOLENS_TH_OP_INSERT, 2, 0}},
        {{ALGOLENS_TH_OP_INSERT, 9, 0}}, {{ALGOLENS_TH_OP_INSERT, 16, 0}},
        {{ALGOLENS_TH_OP_DELETE, 2, 0}}, {{ALGOLENS_TH_OP_SEARCH, 16, 0}},
        {{ALGOLENS_TH_OP_INSERT, 23, 0}}, {{ALGOLENS_TH_OP_SEARCH, 23, 0}}
    }};
    chk(algolens_hash_separate_chaining(7, h_tomb, 8, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 4, "hsc tomb"); algolens_th_result_free(&r);
    chk(algolens_hash_linear_probing(7, h_tomb, 8, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 4, "hlp tomb"); algolens_th_result_free(&r);
    chk(algolens_hash_quadratic_probing(7, h_tomb, 8, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 4, "hqp tomb"); algolens_th_result_free(&r);
    chk(algolens_hash_double_hashing(7, h_tomb, 8, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 4, "hdh tomb"); algolens_th_result_free(&r);

    algolens_th_op_t h_full[] = {{{{ALGOLENS_TH_OP_INSERT, 1, 0}}, {{ALGOLENS_TH_OP_INSERT, 2, 0}}, {{ALGOLENS_TH_OP_INSERT, 3, 0}}, {{ALGOLENS_TH_OP_INSERT, 4, 0}}}};
    chk(algolens_hash_linear_probing(3, h_full, 4, &r) == ALGOLENS_OK && r.last_op_ok == 0 && r.last_value == 3, "hlp full"); algolens_th_result_free(&r);
    chk(algolens_hash_double_hashing(3, h_full, 4, &r) == ALGOLENS_OK && r.last_op_ok == 0 && r.last_value == 3, "hdh full"); algolens_th_result_free(&r);

    /* Quadratic probe exhaustion on cap=7: keys 0,7,14,21 occupy {0,1,4,2}; key 28 exhausts even with 3 free slots */
    algolens_th_op_t h_qex[] = {{{{ALGOLENS_TH_OP_INSERT, 0, 0}}, {{ALGOLENS_TH_OP_INSERT, 7, 0}}, {{ALGOLENS_TH_OP_INSERT, 14, 0}}, {{ALGOLENS_TH_OP_INSERT, 21, 0}}, {{ALGOLENS_TH_OP_INSERT, 28, 0}}}};
    chk(algolens_hash_quadratic_probing(7, h_qex, 5, &r) == ALGOLENS_OK && r.last_op_ok == 0 && r.last_value == 4, "hqp exhaust"); algolens_th_result_free(&r);
    chk(algolens_hash_double_hashing(7, h_qex, 5, &r) == ALGOLENS_OK && r.last_op_ok == 1 && r.last_value == 5, "hdh succeeds where hqp exhausts"); algolens_th_result_free(&r);

    printf("C_TH_FIXTURES_PASS cases=%d\\n", g_cases);
    return 0;
}}
'''


def emit_cpp(educational: bool) -> str:
    inc = str((REPO_ROOT / "libraries" / "cpp" / "include").resolve()).replace("\\", "/")
    return f'''#include <iostream>
#include <limits>
#include <string>
#include <vector>
#include "{inc}/algolens/trees_hashing.hpp"

using namespace algolens::trees_hashing;

static int g_cases = 0;
static void chk(bool cond, const char* msg) {{
    if (!cond) {{
        std::cerr << "CPP_TH_FAIL: " << msg << "\\n";
        std::exit(1);
    }}
    g_cases++;
}}

int main() {{
    /* 1-10: Binary Trees */
    std::vector<int> td{{10, 20, 20, 30, 40, 0, 50}};
    std::vector<unsigned char> nd{{0, 0, 0, 0, 0, 1, 0}};
    chk(binary_tree_preorder(td, nd).values == std::vector<int>({{10, 20, 30, 40, 20, 50}}), "bt pre dup");
    chk(binary_tree_preorder({{}}, {{}}).values.empty(), "bt pre empty");
    chk(binary_tree_inorder(td, nd).values == std::vector<int>({{30, 20, 40, 10, 20, 50}}), "bt in dup");
    chk(binary_tree_postorder(td, nd).values == std::vector<int>({{30, 40, 20, 50, 20, 10}}), "bt post dup");
    chk(binary_tree_level_order(td, nd).values == std::vector<int>({{10, 20, 20, 30, 40, 50}}), "bt lvl dup");
    std::vector<int> lskew{{1, 2, 0, 3, 0, 4}};
    std::vector<unsigned char> nlskew{{0, 0, 1, 0, 1, 0}};
    chk(binary_tree_preorder(lskew, nlskew).values == std::vector<int>({{1, 2, 3, 4}}), "bt lskew");
    chk(binary_tree_height({{}}, {{}}).last_value == -1, "bt h empty");
    chk(binary_tree_height({{42}}, {{}}).last_value == 0, "bt h single");
    chk(binary_tree_height(lskew, nlskew).last_value == 3, "bt h lskew");
    chk(binary_tree_diameter(td, nd).last_value == 4, "bt diam");

    /* 11-20: BST */
    std::vector<int> bst_i{{50, 30, 70, 20, 40, 60, 80}};
    chk(!bst_insertion(bst_i, {{{{ThOpKind::INSERT, 40, 0}}}}).last_op_ok, "bst dup");
    int imin = std::numeric_limits<int>::min(), imax = std::numeric_limits<int>::max();
    chk(bst_insertion({{}}, {{{{ThOpKind::INSERT, imin, 0}}, {{ThOpKind::INSERT, imax, 0}}}}).values == std::vector<int>({{imin, imax}}), "bst int32");
    chk(bst_deletion(bst_i, {{{{ThOpKind::DELETE_KEY, 20, 0}}}}).values.size() == 6, "bst del leaf");
    chk(bst_deletion({{50, 30, 20}}, {{{{ThOpKind::DELETE_KEY, 30, 0}}}}).values == std::vector<int>({{20, 50}}), "bst del 1c");
    chk(bst_deletion(bst_i, {{{{ThOpKind::DELETE_KEY, 50, 0}}}}).values.size() == 6, "bst del root 2c");
    chk(!bst_deletion(bst_i, {{{{ThOpKind::DELETE_KEY, 99, 0}}}}).last_op_ok, "bst del miss");
    chk(bst_searching(bst_i, 60).found, "bst search hit");
    chk(!bst_searching(bst_i, 99).found, "bst search miss");
    chk(!bst_validation({{50, 30, 70, 20, 55}}, {{}}).found, "bst val deep");
    chk(bst_validation({{50, 30, 70, 20, 40}}, {{}}).found, "bst val ok");

    /* 21-27: AVL & RB */
    std::vector<int> exp123{{10, 20, 30}};
    chk(avl_tree_insertion({{30, 20, 10}}, {{}}).values == exp123 && avl_tree_insertion({{30, 20, 10}}, {{}}).last_value == 1, "avl ll");
    chk(avl_tree_insertion({{10, 20, 30}}, {{}}).values == exp123 && avl_tree_insertion({{10, 20, 30}}, {{}}).last_value == 1, "avl rr");
    chk(avl_tree_insertion({{30, 10, 20}}, {{}}).values == exp123 && avl_tree_insertion({{30, 10, 20}}, {{}}).last_value == 1, "avl lr");
    chk(avl_tree_insertion({{10, 30, 20}}, {{}}).values == exp123 && avl_tree_insertion({{10, 30, 20}}, {{}}).last_value == 1, "avl rl");
    auto avld = avl_tree_deletion({{50, 25, 75, 10, 30, 60, 80, 5}}, {{{{ThOpKind::DELETE_KEY, 80, 0}}, {{ThOpKind::DELETE_KEY, 75, 0}}}});
    chk(avld.values.size() == 6 && avld.last_value <= 2, "avl cascade");
    chk(red_black_tree_insertion({{10, 20, 30, 15, 25, 5, 1, 50, 40, 60}}, {{{{ThOpKind::INSERT, 35, 0}}}}).values.size() == 11, "rb ins");
    chk(!red_black_tree_insertion({{10, 20, 30}}, {{{{ThOpKind::INSERT, 20, 0}}}}).last_op_ok, "rb dup");

    /* 28-33: Heaps & PQ */
    chk(min_heap({{15, -3, 7, -3, 20}}, {{{{ThOpKind::EXTRACT, 0, 0}}, {{ThOpKind::EXTRACT, 0, 0}}}}).last_value == -3, "minh dups");
    chk(!min_heap({{}}, {{{{ThOpKind::EXTRACT, 0, 0}}}}).last_op_ok, "minh empty");
    chk(max_heap({{15, -3, 7, -3, 20}}, {{{{ThOpKind::EXTRACT, 0, 0}}, {{ThOpKind::EXTRACT, 0, 0}}}}).last_value == 15, "maxh dups");
    chk(!max_heap({{}}, {{{{ThOpKind::EXTRACT, 0, 0}}}}).last_op_ok, "maxh empty");
    chk(priority_queue({{{{ThOpKind::INSERT, 101, 2}}, {{ThOpKind::INSERT, 102, 1}}, {{ThOpKind::INSERT, 103, 2}}, {{ThOpKind::INSERT, 104, 2}}, {{ThOpKind::EXTRACT, 0, 0}}, {{ThOpKind::EXTRACT, 0, 0}}}}).last_value == 101, "pq fifo");
    chk(!priority_queue({{{{ThOpKind::EXTRACT, 0, 0}}}}).last_op_ok, "pq empty");

    /* 34-38: Tries */
    std::vector<std::string> words{{"cat", "car", "cart", "dog", "cat"}};
    chk(trie_insertion(words).last_value == 4, "trie ins");
    chk(!trie_searching(words, "ca").found, "trie exact vs pref");
    chk(trie_searching(words, "car").found, "trie exact hit");
    auto pref = trie_prefix_matching(words, "ca");
    chk(pref.words == std::vector<std::string>({{"car", "cart", "cat"}}), "trie pref ca");
    chk(trie_prefix_matching(words, "").words.size() == 4, "trie pref empty");

    /* 39-42: Segment & Fenwick */
    std::vector<int> rqi{{2, 5, -1, 4, 9, 3}};
    chk(segment_tree(rqi, {{{{ThOpKind::RANGE_QUERY, 1, 4}}, {{ThOpKind::POINT_UPDATE, 2, 10}}, {{ThOpKind::RANGE_QUERY, 0, 5}}}}).values == std::vector<int>({{17, 33}}), "seg ok");
    chk(!segment_tree(rqi, {{{{ThOpKind::RANGE_QUERY, 2, 1}}}}).last_op_ok, "seg bad");
    chk(fenwick_tree(rqi, {{{{ThOpKind::PREFIX_QUERY, 3, 0}}, {{ThOpKind::RANGE_QUERY, 1, 4}}, {{ThOpKind::POINT_UPDATE, 2, 11}}, {{ThOpKind::RANGE_QUERY, 0, 5}}}}).values == std::vector<int>({{10, 17, 33}}), "bit ok");
    chk(!fenwick_tree(rqi, {{{{ThOpKind::PREFIX_QUERY, -1, 0}}}}).last_op_ok, "bit bad");

    /* 43-50: Hashing */
    std::vector<ThOp> htomb{{
        {{ThOpKind::INSERT, -5, 0}}, {{ThOpKind::INSERT, 2, 0}}, {{ThOpKind::INSERT, 9, 0}}, {{ThOpKind::INSERT, 16, 0}},
        {{ThOpKind::DELETE_KEY, 2, 0}}, {{ThOpKind::SEARCH, 16, 0}}, {{ThOpKind::INSERT, 23, 0}}, {{ThOpKind::SEARCH, 23, 0}}
    }};
    chk(hash_separate_chaining(7, htomb).found && hash_separate_chaining(7, htomb).last_value == 4, "hsc tomb");
    chk(hash_linear_probing(7, htomb).found && hash_linear_probing(7, htomb).last_value == 4, "hlp tomb");
    chk(hash_quadratic_probing(7, htomb).found && hash_quadratic_probing(7, htomb).last_value == 4, "hqp tomb");
    chk(hash_double_hashing(7, htomb).found && hash_double_hashing(7, htomb).last_value == 4, "hdh tomb");

    std::vector<ThOp> hfull{{{{ThOpKind::INSERT, 1, 0}}, {{ThOpKind::INSERT, 2, 0}}, {{ThOpKind::INSERT, 3, 0}}, {{ThOpKind::INSERT, 4, 0}}}};
    chk(!hash_linear_probing(3, hfull).last_op_ok && hash_linear_probing(3, hfull).last_value == 3, "hlp full");
    chk(!hash_double_hashing(3, hfull).last_op_ok && hash_double_hashing(3, hfull).last_value == 3, "hdh full");

    std::vector<ThOp> hqex{{{{ThOpKind::INSERT, 0, 0}}, {{ThOpKind::INSERT, 7, 0}}, {{ThOpKind::INSERT, 14, 0}}, {{ThOpKind::INSERT, 21, 0}}, {{ThOpKind::INSERT, 28, 0}}}};
    chk(!hash_quadratic_probing(7, hqex).last_op_ok && hash_quadratic_probing(7, hqex).last_value == 4, "hqp exhaust");
    chk(hash_double_hashing(7, hqex).last_op_ok && hash_double_hashing(7, hqex).last_value == 5, "hdh succeeds");

    std::cout << "CPP_TH_FIXTURES_PASS cases=" << g_cases << "\\n";
    return 0;
}}
'''


def emit_python(educational: bool) -> str:
    if educational:
        imp_path = str((REPO_ROOT / "implementations" / "python").resolve()).replace("\\", "/")
        imports = f'''import sys
sys.path.insert(0, "{imp_path}")
import binary_tree_preorder as pre, binary_tree_inorder as ino, binary_tree_postorder as post
import binary_tree_level_order as lvl, binary_tree_height as bh, binary_tree_diameter as bd
import bst_insertion as bsti, bst_deletion as bstd, bst_searching as bsts, bst_validation as bstv
import avl_tree_insertion as avli, avl_tree_deletion as avld, red_black_tree_insertion as rbi
import min_heap as minh, max_heap as maxh, priority_queue as pqm
import trie_insertion as ti, trie_searching as ts, trie_prefix_matching as tp
import segment_tree as seg, fenwick_tree as bit
import hash_separate_chaining as hsc, hash_linear_probing as hlp, hash_quadratic_probing as hqp, hash_double_hashing as hdh
'''
        call_prefix = {
            "pre": "pre.binary_tree_preorder", "ino": "ino.binary_tree_inorder",
            "post": "post.binary_tree_postorder", "lvl": "lvl.binary_tree_level_order",
            "bh": "bh.binary_tree_height", "bd": "bd.binary_tree_diameter",
            "bsti": "bsti.bst_insertion", "bstd": "bstd.bst_deletion",
            "bsts": "bsts.bst_searching", "bstv": "bstv.bst_validation",
            "avli": "avli.avl_tree_insertion", "avld": "avld.avl_tree_deletion",
            "rbi": "rbi.red_black_tree_insertion",
            "minh": "minh.min_heap", "maxh": "maxh.max_heap", "pq": "pqm.priority_queue",
            "ti": "ti.trie_insertion", "ts": "ts.trie_searching", "tp": "tp.trie_prefix_matching",
            "seg": "seg.segment_tree", "bit": "bit.fenwick_tree",
            "hsc": "hsc.hash_separate_chaining", "hlp": "hlp.hash_linear_probing",
            "hqp": "hqp.hash_quadratic_probing", "hdh": "hdh.hash_double_hashing",
        }
    else:
        imports = "from algolens import trees_hashing as th\n"
        call_prefix = {
            "pre": "th.binary_tree_preorder", "ino": "th.binary_tree_inorder",
            "post": "th.binary_tree_postorder", "lvl": "th.binary_tree_level_order",
            "bh": "th.binary_tree_height", "bd": "th.binary_tree_diameter",
            "bsti": "th.bst_insertion", "bstd": "th.bst_deletion",
            "bsts": "th.bst_searching", "bstv": "th.bst_validation",
            "avli": "th.avl_tree_insertion", "avld": "th.avl_tree_deletion",
            "rbi": "th.red_black_tree_insertion",
            "minh": "th.min_heap", "maxh": "th.max_heap", "pq": "th.priority_queue",
            "ti": "th.trie_insertion", "ts": "th.trie_searching", "tp": "th.trie_prefix_matching",
            "seg": "th.segment_tree", "bit": "th.fenwick_tree",
            "hsc": "th.hash_separate_chaining", "hlp": "th.hash_linear_probing",
            "hqp": "th.hash_quadratic_probing", "hdh": "th.hash_double_hashing",
        }
    c = call_prefix
    return f'''{imports}
cases = 0
def chk(cond, msg=""):
    global cases
    assert cond, f"PY_TH_FAIL: {{msg}}"
    cases += 1

td = [10, 20, 20, 30, 40, None, 50]
chk({c["pre"]}(td) == [10, 20, 30, 40, 20, 50], "bt pre dup")
chk({c["pre"]}([]) == [], "bt pre empty")
chk({c["ino"]}(td) == [30, 20, 40, 10, 20, 50], "bt in dup")
chk({c["post"]}(td) == [30, 40, 20, 50, 20, 10], "bt post dup")
chk({c["lvl"]}(td) == [10, 20, 20, 30, 40, 50], "bt lvl dup")
lskew = [1, 2, None, 3, None, 4]
chk({c["pre"]}(lskew) == [1, 2, 3, 4], "bt lskew")
chk({c["bh"]}([]) == -1, "bt h empty")
chk({c["bh"]}([42]) == 0, "bt h single")
chk({c["bh"]}(lskew) == 3, "bt h lskew")
chk({c["bd"]}(td) == 4, "bt diam")

bst_i = [50, 30, 70, 20, 40, 60, 80]
chk({c["bsti"]}(bst_i, [("insert", 40)])["last_op_ok"] is False, "bst dup")
chk({c["bsti"]}([], [("insert", -2147483648), ("insert", 2147483647)])["values"] == [-2147483648, 2147483647], "bst int32")
chk(len({c["bstd"]}(bst_i, [("delete", 20)])["values"]) == 6, "bst del leaf")
chk({c["bstd"]}([50, 30, 20], [("delete", 30)])["values"] == [20, 50], "bst del 1c")
chk(len({c["bstd"]}(bst_i, [("delete", 50)])["values"]) == 6, "bst del root 2c")
chk({c["bstd"]}(bst_i, [("delete", 99)])["last_op_ok"] is False, "bst del miss")
chk({c["bsts"]}(bst_i, 60) is True, "bst search hit")
chk({c["bsts"]}(bst_i, 99) is False, "bst search miss")
chk({c["bstv"]}([50, 30, 70, 20, 55]) is False, "bst val deep")
chk({c["bstv"]}([50, 30, 70, 20, 40]) is True, "bst val ok")

chk({c["avli"]}([30, 20, 10], [])["values"] == [10, 20, 30] and {c["avli"]}([30, 20, 10], [])["height"] == 1, "avl ll")
chk({c["avli"]}([10, 20, 30], [])["values"] == [10, 20, 30] and {c["avli"]}([10, 20, 30], [])["height"] == 1, "avl rr")
chk({c["avli"]}([30, 10, 20], [])["values"] == [10, 20, 30] and {c["avli"]}([30, 10, 20], [])["height"] == 1, "avl lr")
chk({c["avli"]}([10, 30, 20], [])["values"] == [10, 20, 30] and {c["avli"]}([10, 30, 20], [])["height"] == 1, "avl rl")
avld = {c["avld"]}([50, 25, 75, 10, 30, 60, 80, 5], [("delete", 80), ("delete", 75)])
chk(len(avld["values"]) == 6 and avld["height"] <= 2, "avl cascade")
chk(len({c["rbi"]}([10, 20, 30, 15, 25, 5, 1, 50, 40, 60], [("insert", 35)])["values"]) == 11, "rb ins")
chk({c["rbi"]}([10, 20, 30], [("insert", 20)])["last_op_ok"] is False, "rb dup")

hi = [15, -3, 7, -3, 20]
chk({c["minh"]}(hi, [("extract",), ("extract",)])["last_value"] == -3, "minh dups")
chk({c["minh"]}([], [("extract",)])["last_op_ok"] is False, "minh empty")
chk({c["maxh"]}(hi, [("extract",), ("extract",)])["last_value"] == 15, "maxh dups")
chk({c["maxh"]}([], [("extract",)])["last_op_ok"] is False, "maxh empty")
chk({c["pq"]}([("enqueue", 101, 2), ("enqueue", 102, 1), ("enqueue", 103, 2), ("enqueue", 104, 2), ("dequeue",), ("dequeue",)])["last_value"] == 101, "pq fifo")
chk({c["pq"]}([("dequeue",)])["last_op_ok"] is False, "pq empty")

words = ["cat", "car", "cart", "dog", "cat"]
chk({c["ti"]}(words) == 4, "trie ins")
chk({c["ts"]}(words, "ca") is False, "trie exact vs pref")
chk({c["ts"]}(words, "car") is True, "trie exact hit")
chk({c["tp"]}(words, "ca") == ["car", "cart", "cat"], "trie pref ca")
chk(len({c["tp"]}(words, "")) == 4, "trie pref empty")

rqi = [2, 5, -1, 4, 9, 3]
chk({c["seg"]}(rqi, [("query", 1, 4), ("update", 2, 10), ("query", 0, 5)])["values"] == [17, 33], "seg ok")
chk({c["seg"]}(rqi, [("query", 2, 1)])["last_op_ok"] is False, "seg bad")
chk({c["bit"]}(rqi, [("prefix", 3), ("range", 1, 4), ("update", 2, 11), ("range", 0, 5)])["values"] == [10, 17, 33], "bit ok")
chk({c["bit"]}(rqi, [("prefix", -1)])["last_op_ok"] is False, "bit bad")

htomb = [("insert", -5), ("insert", 2), ("insert", 9), ("insert", 16), ("delete", 2), ("search", 16), ("insert", 23), ("search", 23)]
chk({c["hsc"]}(7, htomb)["found"] is True and {c["hsc"]}(7, htomb)["size"] == 4, "hsc tomb")
chk({c["hlp"]}(7, htomb)["found"] is True and {c["hlp"]}(7, htomb)["size"] == 4, "hlp tomb")
chk({c["hqp"]}(7, htomb)["found"] is True and {c["hqp"]}(7, htomb)["size"] == 4, "hqp tomb")
chk({c["hdh"]}(7, htomb)["found"] is True and {c["hdh"]}(7, htomb)["size"] == 4, "hdh tomb")

hfull = [("insert", 1), ("insert", 2), ("insert", 3), ("insert", 4)]
chk({c["hlp"]}(3, hfull)["last_op_ok"] is False and {c["hlp"]}(3, hfull)["size"] == 3, "hlp full")
chk({c["hdh"]}(3, hfull)["last_op_ok"] is False and {c["hdh"]}(3, hfull)["size"] == 3, "hdh full")

hqex = [("insert", 0), ("insert", 7), ("insert", 14), ("insert", 21), ("insert", 28)]
chk({c["hqp"]}(7, hqex)["last_op_ok"] is False and {c["hqp"]}(7, hqex)["size"] == 4, "hqp exhaust")
chk({c["hdh"]}(7, hqex)["last_op_ok"] is True and {c["hdh"]}(7, hqex)["size"] == 5, "hdh succeeds")

print(f"PY_TH_FIXTURES_PASS cases={{cases}}")
'''


def emit_js(educational: bool) -> str:
    if educational:
        base = (REPO_ROOT / "implementations" / "javascript").resolve().as_uri()
        imports = f'''
import {{ binaryTreePreorder }} from "{base}/binary_tree_preorder.js";
import {{ binaryTreeInorder }} from "{base}/binary_tree_inorder.js";
import {{ binaryTreePostorder }} from "{base}/binary_tree_postorder.js";
import {{ binaryTreeLevelOrder }} from "{base}/binary_tree_level_order.js";
import {{ binaryTreeHeight }} from "{base}/binary_tree_height.js";
import {{ binaryTreeDiameter }} from "{base}/binary_tree_diameter.js";
import {{ bstInsertion }} from "{base}/bst_insertion.js";
import {{ bstDeletion }} from "{base}/bst_deletion.js";
import {{ bstSearching }} from "{base}/bst_searching.js";
import {{ bstValidation }} from "{base}/bst_validation.js";
import {{ avlTreeInsertion }} from "{base}/avl_tree_insertion.js";
import {{ avlTreeDeletion }} from "{base}/avl_tree_deletion.js";
import {{ redBlackTreeInsertion }} from "{base}/red_black_tree_insertion.js";
import {{ minHeap }} from "{base}/min_heap.js";
import {{ maxHeap }} from "{base}/max_heap.js";
import {{ priorityQueue }} from "{base}/priority_queue.js";
import {{ trieInsertion }} from "{base}/trie_insertion.js";
import {{ trieSearching }} from "{base}/trie_searching.js";
import {{ triePrefixMatching }} from "{base}/trie_prefix_matching.js";
import {{ segmentTree }} from "{base}/segment_tree.js";
import {{ fenwickTree }} from "{base}/fenwick_tree.js";
import {{ hashSeparateChaining }} from "{base}/hash_separate_chaining.js";
import {{ hashLinearProbing }} from "{base}/hash_linear_probing.js";
import {{ hashQuadraticProbing }} from "{base}/hash_quadratic_probing.js";
import {{ hashDoubleHashing }} from "{base}/hash_double_hashing.js";
'''
    else:
        lib = (REPO_ROOT / "libraries" / "javascript" / "src" / "index.js").resolve().as_uri()
        imports = f'''
import {{
  binaryTreePreorder, binaryTreeInorder, binaryTreePostorder, binaryTreeLevelOrder,
  binaryTreeHeight, binaryTreeDiameter,
  bstInsertion, bstDeletion, bstSearching, bstValidation,
  avlTreeInsertion, avlTreeDeletion, redBlackTreeInsertion,
  minHeap, maxHeap, priorityQueue,
  trieInsertion, trieSearching, triePrefixMatching,
  segmentTree, fenwickTree,
  hashSeparateChaining, hashLinearProbing, hashQuadraticProbing, hashDoubleHashing
}} from "{lib}";
'''
    return f'''import assert from 'node:assert/strict';
{imports}
let cases = 0;
const chk = (cond, msg) => {{ assert.ok(cond, msg); cases += 1; }};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const td = [10, 20, 20, 30, 40, null, 50];
chk(eq(binaryTreePreorder(td), [10, 20, 30, 40, 20, 50]), 'bt pre dup');
chk(eq(binaryTreePreorder([]), []), 'bt pre empty');
chk(eq(binaryTreeInorder(td), [30, 20, 40, 10, 20, 50]), 'bt in dup');
chk(eq(binaryTreePostorder(td), [30, 40, 20, 50, 20, 10]), 'bt post dup');
chk(eq(binaryTreeLevelOrder(td), [10, 20, 20, 30, 40, 50]), 'bt lvl dup');
const lskew = [1, 2, null, 3, null, 4];
chk(eq(binaryTreePreorder(lskew), [1, 2, 3, 4]), 'bt lskew');
chk(binaryTreeHeight([]) === -1, 'bt h empty');
chk(binaryTreeHeight([42]) === 0, 'bt h single');
chk(binaryTreeHeight(lskew) === 3, 'bt h lskew');
chk(binaryTreeDiameter(td) === 4, 'bt diam');

const bstI = [50, 30, 70, 20, 40, 60, 80];
chk(bstInsertion(bstI, [{{ kind: 'insert', value: 40 }}]).lastOpOk === false, 'bst dup');
chk(eq(bstInsertion([], [{{ kind: 'insert', value: -2147483648 }}, {{ kind: 'insert', value: 2147483647 }}]).values, [-2147483648, 2147483647]), 'bst int32');
chk(bstDeletion(bstI, [{{ kind: 'delete', value: 20 }}]).values.length === 6, 'bst del leaf');
chk(eq(bstDeletion([50, 30, 20], [{{ kind: 'delete', value: 30 }}]).values, [20, 50]), 'bst del 1c');
chk(bstDeletion(bstI, [{{ kind: 'delete', value: 50 }}]).values.length === 6, 'bst del root 2c');
chk(bstDeletion(bstI, [{{ kind: 'delete', value: 99 }}]).lastOpOk === false, 'bst del miss');
chk(bstSearching(bstI, 60) === true, 'bst search hit');
chk(bstSearching(bstI, 99) === false, 'bst search miss');
chk(bstValidation([50, 30, 70, 20, 55]) === false, 'bst val deep');
chk(bstValidation([50, 30, 70, 20, 40]) === true, 'bst val ok');

chk(eq(avlTreeInsertion([30, 20, 10], []).values, [10, 20, 30]) && avlTreeInsertion([30, 20, 10], []).height === 1, 'avl ll');
chk(eq(avlTreeInsertion([10, 20, 30], []).values, [10, 20, 30]) && avlTreeInsertion([10, 20, 30], []).height === 1, 'avl rr');
chk(eq(avlTreeInsertion([30, 10, 20], []).values, [10, 20, 30]) && avlTreeInsertion([30, 10, 20], []).height === 1, 'avl lr');
chk(eq(avlTreeInsertion([10, 30, 20], []).values, [10, 20, 30]) && avlTreeInsertion([10, 30, 20], []).height === 1, 'avl rl');
const avld = avlTreeDeletion([50, 25, 75, 10, 30, 60, 80, 5], [{{ kind: 'delete', value: 80 }}, {{ kind: 'delete', value: 75 }}]);
chk(avld.values.length === 6 && avld.height <= 2, 'avl cascade');
chk(redBlackTreeInsertion([10, 20, 30, 15, 25, 5, 1, 50, 40, 60], [{{ kind: 'insert', value: 35 }}]).values.length === 11, 'rb ins');
chk(redBlackTreeInsertion([10, 20, 30], [{{ kind: 'insert', value: 20 }}]).lastOpOk === false, 'rb dup');

const hi = [15, -3, 7, -3, 20];
chk(minHeap(hi, [{{ kind: 'extract' }}, {{ kind: 'extract' }}]).lastValue === -3, 'minh dups');
chk(minHeap([], [{{ kind: 'extract' }}]).lastOpOk === false, 'minh empty');
chk(maxHeap(hi, [{{ kind: 'extract' }}, {{ kind: 'extract' }}]).lastValue === 15, 'maxh dups');
chk(maxHeap([], [{{ kind: 'extract' }}]).lastOpOk === false, 'maxh empty');
chk(priorityQueue([
  {{ kind: 'enqueue', value: 101, priority: 2 }}, {{ kind: 'enqueue', value: 102, priority: 1 }},
  {{ kind: 'enqueue', value: 103, priority: 2 }}, {{ kind: 'enqueue', value: 104, priority: 2 }},
  {{ kind: 'dequeue' }}, {{ kind: 'dequeue' }}
]).lastValue === 101, 'pq fifo');
chk(priorityQueue([{{ kind: 'dequeue' }}]).lastOpOk === false, 'pq empty');

const words = ['cat', 'car', 'cart', 'dog', 'cat'];
chk(trieInsertion(words) === 4, 'trie ins');
chk(trieSearching(words, 'ca') === false, 'trie exact vs pref');
chk(trieSearching(words, 'car') === true, 'trie exact hit');
chk(eq(triePrefixMatching(words, 'ca'), ['car', 'cart', 'cat']), 'trie pref ca');
chk(triePrefixMatching(words, '').length === 4, 'trie pref empty');

const rqi = [2, 5, -1, 4, 9, 3];
chk(eq(segmentTree(rqi, [{{ kind: 'query', left: 1, right: 4 }}, {{ kind: 'update', index: 2, value: 10 }}, {{ kind: 'query', left: 0, right: 5 }}]).values, [17, 33]), 'seg ok');
chk(segmentTree(rqi, [{{ kind: 'query', left: 2, right: 1 }}]).lastOpOk === false, 'seg bad');
chk(eq(fenwickTree(rqi, [{{ kind: 'prefix', index: 3 }}, {{ kind: 'range', left: 1, right: 4 }}, {{ kind: 'update', index: 2, delta: 11 }}, {{ kind: 'range', left: 0, right: 5 }}]).values, [10, 17, 33]), 'bit ok');
chk(fenwickTree(rqi, [{{ kind: 'prefix', index: -1 }}]).lastOpOk === false, 'bit bad');

const htomb = [
  {{ kind: 'insert', key: -5 }}, {{ kind: 'insert', key: 2 }}, {{ kind: 'insert', key: 9 }}, {{ kind: 'insert', key: 16 }},
  {{ kind: 'delete', key: 2 }}, {{ kind: 'search', key: 16 }}, {{ kind: 'insert', key: 23 }}, {{ kind: 'search', key: 23 }}
];
chk(hashSeparateChaining(7, htomb).found && hashSeparateChaining(7, htomb).size === 4, 'hsc tomb');
chk(hashLinearProbing(7, htomb).found && hashLinearProbing(7, htomb).size === 4, 'hlp tomb');
chk(hashQuadraticProbing(7, htomb).found && hashQuadraticProbing(7, htomb).size === 4, 'hqp tomb');
chk(hashDoubleHashing(7, htomb).found && hashDoubleHashing(7, htomb).size === 4, 'hdh tomb');

const hfull = [{{ kind: 'insert', key: 1 }}, {{ kind: 'insert', key: 2 }}, {{ kind: 'insert', key: 3 }}, {{ kind: 'insert', key: 4 }}];
chk(hashLinearProbing(3, hfull).lastOpOk === false && hashLinearProbing(3, hfull).size === 3, 'hlp full');
chk(hashDoubleHashing(3, hfull).lastOpOk === false && hashDoubleHashing(3, hfull).size === 3, 'hdh full');

const hqex = [{{ kind: 'insert', key: 0 }}, {{ kind: 'insert', key: 7 }}, {{ kind: 'insert', key: 14 }}, {{ kind: 'insert', key: 21 }}, {{ kind: 'insert', key: 28 }}];
chk(hashQuadraticProbing(7, hqex).lastOpOk === false && hashQuadraticProbing(7, hqex).size === 4, 'hqp exhaust');
chk(hashDoubleHashing(7, hqex).lastOpOk === true && hashDoubleHashing(7, hqex).size === 5, 'hdh succeeds');

console.log(`JS_TH_FIXTURES_PASS cases=${{cases}}`);
'''


def emit_java(educational: bool) -> str:
    imp = "" if educational else "import org.algolens.treeshashing.TreesAndHashing;\n"
    cls = {
        "pre": "BinaryTreePreorder.binaryTreePreorder" if educational else "TreesAndHashing.binaryTreePreorder",
        "ino": "BinaryTreeInorder.binaryTreeInorder" if educational else "TreesAndHashing.binaryTreeInorder",
        "post": "BinaryTreePostorder.binaryTreePostorder" if educational else "TreesAndHashing.binaryTreePostorder",
        "lvl": "BinaryTreeLevelOrder.binaryTreeLevelOrder" if educational else "TreesAndHashing.binaryTreeLevelOrder",
        "bh": "BinaryTreeHeight.binaryTreeHeight" if educational else "TreesAndHashing.binaryTreeHeight",
        "bd": "BinaryTreeDiameter.binaryTreeDiameter" if educational else "TreesAndHashing.binaryTreeDiameter",
        "bsti": "BstInsertion.bstInsertion" if educational else "TreesAndHashing.bstInsertion",
        "bstd": "BstDeletion.bstDeletion" if educational else "TreesAndHashing.bstDeletion",
        "bsts": "BstSearching.bstSearching" if educational else "TreesAndHashing.bstSearching",
        "bstv": "BstValidation.bstValidation" if educational else "TreesAndHashing.bstValidation",
        "avli": "AvlTreeInsertion.avlTreeInsertion" if educational else "TreesAndHashing.avlTreeInsertion",
        "avld": "AvlTreeDeletion.avlTreeDeletion" if educational else "TreesAndHashing.avlTreeDeletion",
        "rbi": "RedBlackTreeInsertion.redBlackTreeInsertion" if educational else "TreesAndHashing.redBlackTreeInsertion",
        "minh": "MinHeap.minHeap" if educational else "TreesAndHashing.minHeap",
        "maxh": "MaxHeap.maxHeap" if educational else "TreesAndHashing.maxHeap",
        "pq": "PriorityQueueDS.priorityQueue" if educational else "TreesAndHashing.priorityQueue",
        "ti": "TrieInsertion.trieInsertion" if educational else "TreesAndHashing.trieInsertion",
        "ts": "TrieSearching.trieSearching" if educational else "TreesAndHashing.trieSearching",
        "tp": "TriePrefixMatching.triePrefixMatching" if educational else "TreesAndHashing.triePrefixMatching",
        "seg": "SegmentTree.segmentTree" if educational else "TreesAndHashing.segmentTree",
        "bit": "FenwickTree.fenwickTree" if educational else "TreesAndHashing.fenwickTree",
        "hsc": "HashSeparateChaining.hashSeparateChaining" if educational else "TreesAndHashing.hashSeparateChaining",
        "hlp": "HashLinearProbing.hashLinearProbing" if educational else "TreesAndHashing.hashLinearProbing",
        "hqp": "HashQuadraticProbing.hashQuadraticProbing" if educational else "TreesAndHashing.hashQuadraticProbing",
        "hdh": "HashDoubleHashing.hashDoubleHashing" if educational else "TreesAndHashing.hashDoubleHashing",
    }
    return f'''import java.util.*;
{imp}
public class TreeHashingFixtures {{
    static int cases = 0;
    static void chk(boolean c, String m) {{
        if (!c) throw new AssertionError("JAVA_TH_FAIL: " + m);
        cases++;
    }}
    public static void main(String[] args) {{
        int[] td = {{10, 20, 20, 30, 40, 0, 50}};
        boolean[] nd = {{false, false, false, false, false, true, false}};
        chk(Arrays.equals({cls["pre"]}(td, nd), new int[]{{10, 20, 30, 40, 20, 50}}), "bt pre dup");
        chk({cls["pre"]}(new int[]{{}}, new boolean[]{{}}).length == 0, "bt pre empty");
        chk(Arrays.equals({cls["ino"]}(td, nd), new int[]{{30, 20, 40, 10, 20, 50}}), "bt in dup");
        chk(Arrays.equals({cls["post"]}(td, nd), new int[]{{30, 40, 20, 50, 20, 10}}), "bt post dup");
        chk(Arrays.equals({cls["lvl"]}(td, nd), new int[]{{10, 20, 20, 30, 40, 50}}), "bt lvl dup");
        int[] lskew = {{1, 2, 0, 3, 0, 4}};
        boolean[] nlskew = {{false, false, true, false, true, false}};
        chk(Arrays.equals({cls["pre"]}(lskew, nlskew), new int[]{{1, 2, 3, 4}}), "bt lskew");
        chk({cls["bh"]}(new int[]{{}}, new boolean[]{{}}) == -1, "bt h empty");
        chk({cls["bh"]}(new int[]{{42}}, new boolean[]{{}}) == 0, "bt h single");
        chk({cls["bh"]}(lskew, nlskew) == 3, "bt h lskew");
        chk({cls["bd"]}(td, nd) == 4, "bt diam");

        int[] bstI = {{50, 30, 70, 20, 40, 60, 80}};
        chk({cls["bsti"]}(bstI, new int[]{{1}}, new int[]{{40}})[0] == 0, "bst dup");
        chk(Arrays.equals({cls["bsti"]}(new int[]{{}}, new int[]{{1, 1}}, new int[]{{Integer.MIN_VALUE, Integer.MAX_VALUE}}), new int[]{{1, Integer.MIN_VALUE, Integer.MAX_VALUE}}), "bst int32");
        chk({cls["bstd"]}(bstI, new int[]{{2}}, new int[]{{20}}).length == 7, "bst del leaf");
        chk(Arrays.equals({cls["bstd"]}(new int[]{{50, 30, 20}}, new int[]{{2}}, new int[]{{30}}), new int[]{{1, 20, 50}}), "bst del 1c");
        chk({cls["bstd"]}(bstI, new int[]{{2}}, new int[]{{50}}).length == 7, "bst del root 2c");
        chk({cls["bstd"]}(bstI, new int[]{{2}}, new int[]{{99}})[0] == 0, "bst del miss");
        chk({cls["bsts"]}(bstI, 60), "bst search hit");
        chk(!{cls["bsts"]}(bstI, 99), "bst search miss");
        chk(!{cls["bstv"]}(new int[]{{50, 30, 70, 20, 55}}, new boolean[]{{}}), "bst val deep");
        chk({cls["bstv"]}(new int[]{{50, 30, 70, 20, 40}}, new boolean[]{{}}), "bst val ok");

        chk(Arrays.equals({cls["avli"]}(new int[]{{30, 20, 10}}, new int[]{{}}, new int[]{{}}), new int[]{{1, 1, 10, 20, 30}}), "avl ll");
        chk(Arrays.equals({cls["avli"]}(new int[]{{10, 20, 30}}, new int[]{{}}, new int[]{{}}), new int[]{{1, 1, 10, 20, 30}}), "avl rr");
        chk(Arrays.equals({cls["avli"]}(new int[]{{30, 10, 20}}, new int[]{{}}, new int[]{{}}), new int[]{{1, 1, 10, 20, 30}}), "avl lr");
        chk(Arrays.equals({cls["avli"]}(new int[]{{10, 30, 20}}, new int[]{{}}, new int[]{{}}), new int[]{{1, 1, 10, 20, 30}}), "avl rl");
        int[] avld = {cls["avld"]}(new int[]{{50, 25, 75, 10, 30, 60, 80, 5}}, new int[]{{2, 2}}, new int[]{{80, 75}});
        chk(avld.length == 8 && avld[1] <= 2, "avl cascade");
        chk({cls["rbi"]}(new int[]{{10, 20, 30, 15, 25, 5, 1, 50, 40, 60}}, new int[]{{1}}, new int[]{{35}}).length == 12, "rb ins");
        chk({cls["rbi"]}(new int[]{{10, 20, 30}}, new int[]{{1}}, new int[]{{20}})[0] == 0, "rb dup");

        int[] hi = {{15, -3, 7, -3, 20}};
        chk({cls["minh"]}(hi, new int[]{{4, 4}}, new int[]{{0, 0}})[1] == -3, "minh dups");
        chk({cls["minh"]}(new int[]{{}}, new int[]{{4}}, new int[]{{0}})[0] == 0, "minh empty");
        chk({cls["maxh"]}(hi, new int[]{{4, 4}}, new int[]{{0, 0}})[1] == 15, "maxh dups");
        chk({cls["maxh"]}(new int[]{{}}, new int[]{{4}}, new int[]{{0}})[0] == 0, "maxh empty");
        chk({cls["pq"]}(new int[]{{1, 1, 1, 1, 4, 4}}, new int[]{{101, 102, 103, 104, 0, 0}}, new int[]{{2, 1, 2, 2, 0, 0}})[1] == 101, "pq fifo");
        chk({cls["pq"]}(new int[]{{4}}, new int[]{{0}}, new int[]{{0}})[0] == 0, "pq empty");

        String[] words = {{"cat", "car", "cart", "dog", "cat"}};
        chk({cls["ti"]}(words) == 4, "trie ins");
        chk(!{cls["ts"]}(words, "ca"), "trie exact vs pref");
        chk({cls["ts"]}(words, "car"), "trie exact hit");
        chk(Arrays.equals({cls["tp"]}(words, "ca"), new String[]{{"car", "cart", "cat"}}), "trie pref ca");
        chk({cls["tp"]}(words, "").length == 4, "trie pref empty");

        int[] rqi = {{2, 5, -1, 4, 9, 3}};
        chk(Arrays.equals({cls["seg"]}(rqi, new int[]{{6, 7, 6}}, new int[]{{1, 2, 0}}, new int[]{{4, 10, 5}}), new long[]{{1L, 17L, 33L}}), "seg ok");
        chk({cls["seg"]}(rqi, new int[]{{6}}, new int[]{{2}}, new int[]{{1}})[0] == 0L, "seg bad");
        chk(Arrays.equals({cls["bit"]}(rqi, new int[]{{8, 6, 7, 6}}, new int[]{{3, 1, 2, 0}}, new int[]{{0, 4, 11, 5}}), new long[]{{1L, 10L, 17L, 33L}}), "bit ok");
        chk({cls["bit"]}(rqi, new int[]{{8}}, new int[]{{-1}}, new int[]{{0}})[0] == 0L, "bit bad");

        int[] hk = {{1, 1, 1, 1, 2, 3, 1, 3}};
        int[] hv = {{-5, 2, 9, 16, 2, 16, 23, 23}};
        chk({cls["hsc"]}(7, hk, hv)[1] == 1 && {cls["hsc"]}(7, hk, hv)[2] == 4, "hsc tomb");
        chk({cls["hlp"]}(7, hk, hv)[1] == 1 && {cls["hlp"]}(7, hk, hv)[2] == 4, "hlp tomb");
        chk({cls["hqp"]}(7, hk, hv)[1] == 1 && {cls["hqp"]}(7, hk, hv)[2] == 4, "hqp tomb");
        chk({cls["hdh"]}(7, hk, hv)[1] == 1 && {cls["hdh"]}(7, hk, hv)[2] == 4, "hdh tomb");

        int[] fk = {{1, 1, 1, 1}}, fv = {{1, 2, 3, 4}};
        chk({cls["hlp"]}(3, fk, fv)[0] == 0 && {cls["hlp"]}(3, fk, fv)[2] == 3, "hlp full");
        chk({cls["hdh"]}(3, fk, fv)[0] == 0 && {cls["hdh"]}(3, fk, fv)[2] == 3, "hdh full");

        int[] qk = {{1, 1, 1, 1, 1}}, qv = {{0, 7, 14, 21, 28}};
        chk({cls["hqp"]}(7, qk, qv)[0] == 0 && {cls["hqp"]}(7, qk, qv)[2] == 4, "hqp exhaust");
        chk({cls["hdh"]}(7, qk, qv)[0] == 1 && {cls["hdh"]}(7, qk, qv)[2] == 5, "hdh succeeds");

        System.out.println("JAVA_TH_FIXTURES_PASS cases=" + cases);
    }}
}}
'''


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit("Usage: tree-hashing-fixtures.py <c|cpp|python|javascript|java> <output_path> [--educational]")
    lang = sys.argv[1]
    out_path = Path(sys.argv[2])
    educational = "--educational" in sys.argv[3:]
    emitters = {
        "c": emit_c,
        "cpp": emit_cpp,
        "python": emit_python,
        "javascript": emit_js,
        "java": emit_java,
    }
    if lang not in emitters:
        sys.exit(f"Unsupported language: {lang}")
    out_path.write_text(emitters[lang](educational), encoding="utf-8")


if __name__ == "__main__":
    main()
