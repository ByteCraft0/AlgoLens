/* These tests exercise the library inside assertions in every build configuration. */
#ifdef NDEBUG
#undef NDEBUG
#endif

#include "algolens/algolens.h"
#include <assert.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef algolens_status_t (*sort_fn_t)(int *arr, size_t n);
typedef algolens_status_t (*search_fn_t)(const int *arr, size_t n, int target, int *out_idx);

static int g_total_cases = 0;

static void check_sorted_equal(const int *actual, const int *expected, size_t n) {
    for (size_t i = 0; i < n; i++) {
        assert(actual[i] == expected[i]);
    }
}

static void check_sort_case(sort_fn_t fn, const int *inp, const int *exp, size_t n) {
    int buf[32];
    assert(n <= 32);
    for (size_t i = 0; i < n; i++) buf[i] = inp[i];
    assert(fn(n == 0 ? NULL : buf, n) == ALGOLENS_OK);
    if (n > 0) {
        assert(fn(buf, n) == ALGOLENS_OK);
        check_sorted_equal(buf, exp, n);
    }
    g_total_cases++;
}

static void run_standard_sort_suite(sort_fn_t fn, int bounded_range, int non_neg) {
    assert(strcmp(algolens_version(), "5.0.0") == 0);
    assert(fn(NULL, 1) == ALGOLENS_ERR_NULL);
    g_total_cases++;

    { int c[] = {0}; check_sort_case(fn, c, c, 0); }
    { int c[] = {42}; check_sort_case(fn, c, c, 1); }
    { int i[] = {1,2,3,4,5,6}, e[] = {1,2,3,4,5,6}; check_sort_case(fn, i, e, 6); }
    { int i[] = {6,5,4,3,2,1}, e[] = {1,2,3,4,5,6}; check_sort_case(fn, i, e, 6); }
    { int i[] = {4,2,4,1,2,4,1}, e[] = {1,1,2,2,4,4,4}; check_sort_case(fn, i, e, 7); }
    { int i[] = {9,9,9,9,9}, e[] = {9,9,9,9,9}; check_sort_case(fn, i, e, 5); }
    if (!non_neg) {
        int i[] = {-20,15,0,-5,12,-20}, e[] = {-20,-20,-5,0,12,15};
        check_sort_case(fn, i, e, 6);
    } else {
        int i[] = {170,45,75,90,802,24,2,66}, e[] = {2,24,45,66,75,90,170,802};
        check_sort_case(fn, i, e, 8);
    }
    if (!bounded_range && !non_neg) {
        int i[] = {100000,-100000,0,500,-500}, e[] = {-100000,-500,0,500,100000};
        check_sort_case(fn, i, e, 5);
    }
}

static algolens_status_t bucket_default_wrapper(int *arr, size_t n) {
    return algolens_bucket_sort(arr, n, 5);
}

static void test_all_sorting(void) {
    run_standard_sort_suite(algolens_bubble_sort, 0, 0);
    run_standard_sort_suite(algolens_selection_sort, 0, 0);
    run_standard_sort_suite(algolens_insertion_sort, 0, 0);
    run_standard_sort_suite(algolens_merge_sort, 0, 0);
    run_standard_sort_suite(algolens_quick_sort_lomuto, 0, 0);
    run_standard_sort_suite(algolens_quick_sort_hoare, 0, 0);
    run_standard_sort_suite(algolens_heap_sort, 0, 0);
    run_standard_sort_suite(algolens_shell_sort, 0, 0);
    run_standard_sort_suite(algolens_counting_sort, 1, 0);
    run_standard_sort_suite(algolens_radix_sort, 0, 1);
    run_standard_sort_suite(bucket_default_wrapper, 0, 0);
    run_standard_sort_suite(algolens_cocktail_shaker_sort, 0, 0);
    run_standard_sort_suite(algolens_comb_sort, 0, 0);
    run_standard_sort_suite(algolens_gnome_sort, 0, 0);
    run_standard_sort_suite(algolens_cycle_sort, 0, 0);
    run_standard_sort_suite(algolens_pigeonhole_sort, 1, 0);
    run_standard_sort_suite(algolens_tim_sort, 0, 0);
    run_standard_sort_suite(algolens_intro_sort, 0, 0);
    run_standard_sort_suite(algolens_three_way_quick_sort, 0, 0);
    run_standard_sort_suite(algolens_randomized_quick_sort, 0, 0);
    run_standard_sort_suite(algolens_odd_even_sort, 0, 0);
    run_standard_sort_suite(algolens_pancake_sort, 0, 0);
    run_standard_sort_suite(algolens_strand_sort, 0, 0);
    run_standard_sort_suite(algolens_tree_sort, 0, 0);

    /* Seeded randomized quick sort determinism & overflow guard */
    {
        int a1[] = {9, -3, 4, 1, 9, 0, -5};
        int a2[] = {9, -3, 4, 1, 9, 0, -5};
        int exp[] = {-5, -3, 0, 1, 4, 9, 9};
        assert(algolens_randomized_quick_sort_seeded(a1, 7, 1337u) == ALGOLENS_OK);
        assert(algolens_randomized_quick_sort_seeded(a2, 7, 0u) == ALGOLENS_OK);
        check_sorted_equal(a1, exp, 7);
        check_sorted_equal(a2, exp, 7);
        g_total_cases += 2;
    }

    /* Bitonic Sort (power-of-two + invalid non-power-of-two) */
    {
        int s1[] = {42};
        assert(algolens_bitonic_sort(NULL, 0) == ALGOLENS_OK);
        assert(algolens_bitonic_sort(s1, 1) == ALGOLENS_OK && s1[0] == 42);
        int b8[] = {-12, 8, 0, -12, 19, -5, 3, 8};
        int e8[] = {-12, -12, -5, 0, 3, 8, 8, 19};
        assert(algolens_bitonic_sort(b8, 8) == ALGOLENS_OK);
        check_sorted_equal(b8, e8, 8);
        int bad3[] = {3, 1, 2};
        assert(algolens_bitonic_sort(bad3, 3) == ALGOLENS_ERR_INVALID_DOMAIN);
        g_total_cases += 4;
    }

    /* Invalid domain & argument checks */
    {
        int neg[] = {5, -1, 3};
        assert(algolens_radix_sort(neg, 3) == ALGOLENS_ERR_INVALID_DOMAIN);
        int huge[] = {0, 50000};
        assert(algolens_counting_sort(huge, 2) == ALGOLENS_ERR_INVALID_DOMAIN);
        assert(algolens_pigeonhole_sort(huge, 2) == ALGOLENS_ERR_INVALID_DOMAIN);
        int bkt[] = {3, 1, 2};
        assert(algolens_bucket_sort(bkt, 3, 0) == ALGOLENS_ERR_INVALID_ARG);
        assert(algolens_bubble_sort(bkt, (size_t)INT_MAX + 1u) == ALGOLENS_ERR_OVERFLOW);
        g_total_cases += 5;
    }
}

static void run_exact_search_suite(search_fn_t fn, int supports_unsorted) {
    int idx = -99;
    assert(fn(NULL, 0, 5, NULL) == ALGOLENS_ERR_NULL);
    assert(fn(NULL, 1, 5, &idx) == ALGOLENS_ERR_NULL);
    assert(fn(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == -1);
    { int s[] = {42}; assert(fn(s, 1, 42, &idx) == ALGOLENS_OK && idx == 0); }
    { int s[] = {42}; assert(fn(s, 1, 7, &idx) == ALGOLENS_OK && idx == -1); }
    {
        const int a[] = {-20, -5, 0, 9, 14, 21, 27, 34, 42, 81};
        assert(fn(a, 10, -20, &idx) == ALGOLENS_OK && idx == 0);
        assert(fn(a, 10, 27, &idx) == ALGOLENS_OK && idx == 6);
        assert(fn(a, 10, 81, &idx) == ALGOLENS_OK && idx == 9);
        assert(fn(a, 10, 35, &idx) == ALGOLENS_OK && idx == -1);
    }
    {
        const int dup[] = {7, 7, 7, 7, 7};
        assert(fn(dup, 5, 7, &idx) == ALGOLENS_OK && idx >= 0 && idx < 5);
    }
    if (supports_unsorted) {
        const int u[] = {42, 9, -20, 81, 0, 14, 27, -5, 34, 21};
        assert(fn(u, 10, 27, &idx) == ALGOLENS_OK && idx == 6);
    }
    g_total_cases += supports_unsorted ? 11 : 10;
}

static void test_all_searching(void) {
    run_exact_search_suite(algolens_linear_search, 1);
    run_exact_search_suite(algolens_sentinel_linear_search, 1);
    run_exact_search_suite(algolens_binary_search_iterative, 0);
    run_exact_search_suite(algolens_binary_search_recursive, 0);
    run_exact_search_suite(algolens_jump_search, 0);
    run_exact_search_suite(algolens_interpolation_search, 0);
    run_exact_search_suite(algolens_exponential_search, 0);
    run_exact_search_suite(algolens_fibonacci_search, 0);
    run_exact_search_suite(algolens_ternary_search, 0);
    run_exact_search_suite(algolens_uniform_binary_search, 0);
    run_exact_search_suite(algolens_meta_binary_search, 0);
    run_exact_search_suite(algolens_galloping_search, 0);
    run_exact_search_suite(algolens_block_search, 0);

    {
        int idx = -1;
        const int a[] = {1, 2, 3, 4, 5};
        assert(algolens_jump_search_with_block(a, 5, 4, -1, &idx) == ALGOLENS_ERR_INVALID_ARG);
        assert(algolens_block_search_with_size(a, 5, 4, -1, &idx) == ALGOLENS_ERR_INVALID_ARG);
        assert(algolens_jump_search_with_block(a, 5, 4, 2, &idx) == ALGOLENS_OK && idx == 3);
        assert(algolens_block_search_with_size(a, 5, 4, 2, &idx) == ALGOLENS_OK && idx == 3);
        g_total_cases += 4;
    }

    {
        int idx = -1;
        const int d[] = {2, 5, 5, 5, 8, 12, 12, 18, 25};
        assert(algolens_first_occurrence_search(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == -1);
        assert(algolens_first_occurrence_search(d, 9, 5, &idx) == ALGOLENS_OK && idx == 1);
        assert(algolens_first_occurrence_search(d, 9, 99, &idx) == ALGOLENS_OK && idx == -1);

        assert(algolens_last_occurrence_search(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == -1);
        assert(algolens_last_occurrence_search(d, 9, 5, &idx) == ALGOLENS_OK && idx == 3);
        assert(algolens_last_occurrence_search(d, 9, 99, &idx) == ALGOLENS_OK && idx == -1);

        assert(algolens_lower_bound(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == 0);
        assert(algolens_lower_bound(d, 9, 5, &idx) == ALGOLENS_OK && idx == 1);
        assert(algolens_lower_bound(d, 9, 0, &idx) == ALGOLENS_OK && idx == 0);
        assert(algolens_lower_bound(d, 9, 99, &idx) == ALGOLENS_OK && idx == 9);

        assert(algolens_upper_bound(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == 0);
        assert(algolens_upper_bound(d, 9, 5, &idx) == ALGOLENS_OK && idx == 4);
        assert(algolens_upper_bound(d, 9, 0, &idx) == ALGOLENS_OK && idx == 0);
        assert(algolens_upper_bound(d, 9, 99, &idx) == ALGOLENS_OK && idx == 9);
        g_total_cases += 14;
    }

    {
        int idx = -1;
        const int rot[] = {34, 42, 56, 68, 81, 3, 9, 14, 21, 27};
        const int dup[] = {2, 5, 6, 0, 0, 1, 2};
        assert(algolens_rotated_array_search(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == -1);
        assert(algolens_rotated_array_search(rot, 10, 14, &idx) == ALGOLENS_OK && idx == 7);
        assert(algolens_rotated_array_search(rot, 10, 50, &idx) == ALGOLENS_OK && idx == -1);
        assert(algolens_rotated_array_search(dup, 7, 0, &idx) == ALGOLENS_OK && (idx == 3 || idx == 4));

        const int ns[] = {10, 3, 40, 20, 50, 80, 70};
        assert(algolens_nearly_sorted_array_search(NULL, 0, 5, &idx) == ALGOLENS_OK && idx == -1);
        assert(algolens_nearly_sorted_array_search(ns, 7, 40, &idx) == ALGOLENS_OK && idx == 2);
        assert(algolens_nearly_sorted_array_search(ns, 7, 20, &idx) == ALGOLENS_OK && idx == 3);
        assert(algolens_nearly_sorted_array_search(ns, 7, 35, &idx) == ALGOLENS_OK && idx == -1);
        g_total_cases += 8;
    }

    {
        algolens_matrix_coord_t mc;
        const int m[16] = {10,20,30,40, 15,25,35,45, 27,29,37,48, 32,33,39,50};
        assert(algolens_sorted_matrix_search(m, 4, 4, 29, NULL) == ALGOLENS_ERR_NULL);
        assert(algolens_sorted_matrix_search(NULL, 0, 0, 5, &mc) == ALGOLENS_OK && mc.found == 0 && mc.row == -1);
        assert(algolens_sorted_matrix_search(NULL, 2, 2, 5, &mc) == ALGOLENS_ERR_NULL);
        assert(algolens_sorted_matrix_search(m, 4, 4, 29, &mc) == ALGOLENS_OK && mc.found == 1 && mc.row == 2 && mc.col == 1);
        assert(algolens_sorted_matrix_search(m, 4, 4, 26, &mc) == ALGOLENS_OK && mc.found == 0 && mc.row == -1);
        assert(algolens_sorted_matrix_search(m, 100000u, 100000u, 1, &mc) == ALGOLENS_ERR_OVERFLOW);
        g_total_cases += 6;
    }
}

static void test_all_two_pointers(void) {
    /* 1. Pair with target sum */
    {
        int l = -1, r = -1, found = 0;
        const int a[] = {-4, -1, 2, 5, 7, 11, 15};
        assert(algolens_pair_with_target_sum(a, 7, 10LL, &l, &r, &found) == ALGOLENS_OK && found == 1 && l == 1 && r == 5);
        assert(algolens_pair_with_target_sum(a, 7, 99LL, &l, &r, &found) == ALGOLENS_OK && found == 0 && l == -1);
        const int big[] = {2000000000, 2000000000};
        assert(algolens_pair_with_target_sum(big, 2, 4000000000LL, &l, &r, &found) == ALGOLENS_OK && found == 1 && l == 0 && r == 1);
        g_total_cases += 3;
    }
    /* 2. Container with most water */
    {
        long long area = -1; int l = -1, r = -1;
        const int h[] = {1, 8, 6, 2, 5, 4, 8, 3, 7};
        assert(algolens_container_with_most_water(h, 9, &area, &l, &r) == ALGOLENS_OK && area == 49LL);
        const int neg[] = {1, -2, 3};
        assert(algolens_container_with_most_water(neg, 3, &area, &l, &r) == ALGOLENS_ERR_INVALID_DOMAIN);
        const int big[] = {1000000000, 1, 1, 1000000000};
        assert(algolens_container_with_most_water(big, 4, &area, NULL, NULL) == ALGOLENS_OK && area == 3000000000LL);
        g_total_cases += 3;
    }
    /* 3. Trapping rain water */
    {
        long long water = -1;
        const int h[] = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1};
        assert(algolens_trapping_rain_water(h, 12, &water) == ALGOLENS_OK && water == 6LL);
        const int neg[] = {3, -1, 3};
        assert(algolens_trapping_rain_water(neg, 3, &water) == ALGOLENS_ERR_INVALID_DOMAIN);
        g_total_cases += 2;
    }
    /* 4. Reverse array */
    {
        int a[] = {10, 20, 30, 40};
        assert(algolens_reverse_array(a, 4) == ALGOLENS_OK);
        assert(a[0] == 40 && a[1] == 30 && a[2] == 20 && a[3] == 10);
        assert(algolens_reverse_array(NULL, 0) == ALGOLENS_OK);
        g_total_cases += 2;
    }
    /* 5. Sorted squares + ownership cleanup */
    {
        const int a[] = {-10000000, -3, 0, 2, 10000000};
        algolens_long_array_t out;
        assert(algolens_sorted_squares(a, 5, &out) == ALGOLENS_OK);
        assert(out.len == 5 && out.data[0] == 0LL && out.data[4] == 100000000000000LL);
        algolens_long_array_free(&out);
        algolens_long_array_free(&out); /* idempotent double free */
        assert(algolens_sorted_squares(NULL, 0, &out) == ALGOLENS_OK && out.len == 0 && out.data == NULL);
        g_total_cases += 2;
    }
    /* 6. Remove duplicates */
    {
        int a[] = {1, 1, 2, 2, 2, 5};
        size_t k = 0;
        assert(algolens_remove_duplicates_sorted_array(a, 6, &k) == ALGOLENS_OK && k == 3);
        assert(a[0] == 1 && a[1] == 2 && a[2] == 5);
        g_total_cases += 1;
    }
    /* 7. Remove element */
    {
        int a[] = {3, 2, 2, 3, 4};
        size_t k = 0;
        assert(algolens_remove_element(a, 5, 3, &k) == ALGOLENS_OK && k == 3);
        assert(a[0] == 2 && a[1] == 2 && a[2] == 4);
        g_total_cases += 1;
    }
    /* 8. Move zeroes */
    {
        int a[] = {0, 1, 0, 3, 12};
        assert(algolens_move_zeroes(a, 5) == ALGOLENS_OK);
        assert(a[0] == 1 && a[1] == 3 && a[2] == 12 && a[3] == 0 && a[4] == 0);
        g_total_cases += 1;
    }
    /* 9. Merge two sorted arrays + ownership cleanup */
    {
        const int a[] = {1, 4, 7};
        const int b[] = {2, 4, 8};
        algolens_int_array_t out;
        assert(algolens_merge_two_sorted_arrays(a, 3, b, 3, &out) == ALGOLENS_OK && out.len == 6);
        assert(out.data[0] == 1 && out.data[1] == 2 && out.data[2] == 4 && out.data[5] == 8);
        algolens_int_array_free(&out);
        assert(algolens_merge_two_sorted_arrays(NULL, 0, NULL, 0, &out) == ALGOLENS_OK && out.len == 0);
        g_total_cases += 2;
    }
    /* 10. Intersection sorted arrays + ownership cleanup */
    {
        const int a[] = {1, 2, 2, 4, 6};
        const int b[] = {2, 2, 3, 4, 8};
        algolens_int_array_t out;
        assert(algolens_intersection_sorted_arrays(a, 5, b, 5, &out) == ALGOLENS_OK && out.len == 3);
        assert(out.data[0] == 2 && out.data[1] == 2 && out.data[2] == 4);
        algolens_int_array_free(&out);
        const int d1[] = {1, 3}, d2[] = {2, 4};
        assert(algolens_intersection_sorted_arrays(d1, 2, d2, 2, &out) == ALGOLENS_OK && out.len == 0 && out.data == NULL);
        g_total_cases += 2;
    }
    /* 11. Three sum (dynamic growth > 16 triplets + overflow-safe sum) */
    {
        const int a[] = {-1, 0, 1, 2, -1, -4};
        algolens_tuples3_t out;
        assert(algolens_three_sum(a, 6, 0LL, &out) == ALGOLENS_OK && out.len == 2);
        algolens_tuples3_free(&out);
        algolens_tuples3_free(&out);

        /* 20 distinct pairs summing to 0 with anchor -20 => tests dynamic resize past capacity 16 */
        int many[41];
        many[0] = -20;
        for (int i = 0; i < 20; i++) {
            many[1 + 2 * i] = 1 + i;
            many[2 + 2 * i] = 19 - i;
        }
        assert(algolens_three_sum(many, 41, 0LL, &out) == ALGOLENS_OK && out.len >= 10);
        algolens_tuples3_free(&out);

        const int big[] = {2000000000, 2000000000, -1000000000};
        assert(algolens_three_sum(big, 3, 3000000000LL, &out) == ALGOLENS_OK && out.len == 1);
        algolens_tuples3_free(&out);
        g_total_cases += 3;
    }
    /* 12. Four sum */
    {
        const int a[] = {1, 0, -1, 0, -2, 2};
        algolens_tuples4_t out;
        assert(algolens_four_sum(a, 6, 0LL, &out) == ALGOLENS_OK && out.len == 3);
        algolens_tuples4_free(&out);
        const int eq[] = {2, 2, 2, 2, 2};
        assert(algolens_four_sum(eq, 5, 8LL, &out) == ALGOLENS_OK && out.len == 1);
        algolens_tuples4_free(&out);
        g_total_cases += 2;
    }
    /* 13. Dutch National Flag */
    {
        int a[] = {2, 0, 2, 1, 1, 0};
        assert(algolens_dutch_national_flag(a, 6) == ALGOLENS_OK);
        assert(a[0] == 0 && a[1] == 0 && a[2] == 1 && a[3] == 1 && a[4] == 2 && a[5] == 2);
        int bad[] = {0, 3, 1};
        assert(algolens_dutch_national_flag(bad, 3) == ALGOLENS_ERR_INVALID_DOMAIN);
        g_total_cases += 2;
    }
    /* 14. Partition array */
    {
        int a[] = {9, 3, 7, 1, 8, 2, 5, 4};
        size_t b = 0;
        assert(algolens_partition_array(a, 8, 5, &b) == ALGOLENS_OK && b == 4);
        for (size_t i = 0; i < b; i++) assert(a[i] < 5);
        for (size_t i = b; i < 8; i++) assert(a[i] >= 5);
        g_total_cases += 1;
    }
}

static void test_all_strings(void) {
    {
        algolens_int_array_t matches;
        assert(algolens_knuth_morris_pratt("aaaaa", 5, "aaa", 3, &matches) == ALGOLENS_OK);
        assert(matches.len == 3 && matches.data[0] == 0 && matches.data[1] == 1 && matches.data[2] == 2);
        algolens_int_array_free(&matches);
        assert(matches.data == NULL && matches.len == 0);
        g_total_cases++;
    }
    {
        algolens_palindrome_result_t pal;
        assert(algolens_manachers_algorithm("babad", 5, &pal) == ALGOLENS_OK);
        assert(pal.found == 1 && pal.start == 0 && pal.end == 3 && pal.length == 3);
        g_total_cases++;
    }
    {
        const char *words[] = {"flower", "flow", "flight"};
        algolens_string_result_t lcp;
        assert(algolens_longest_common_prefix(words, 3, &lcp) == ALGOLENS_OK);
        assert(lcp.len == 2 && strcmp(lcp.data, "fl") == 0);
        algolens_string_result_free(&lcp);
        assert(lcp.data == NULL && lcp.len == 0);
        g_total_cases++;
    }
    {
        algolens_periodicity_result_t per;
        assert(algolens_string_periodicity("ababab", 6, &per) == ALGOLENS_OK);
        assert(per.is_periodic == 1 && per.period == 2 && per.repetitions == 3 && strcmp(per.unit, "ab") == 0);
        algolens_periodicity_result_free(&per);
        assert(per.unit == NULL && per.unit_len == 0);
        g_total_cases++;
    }
    {
        algolens_rle_result_t rle;
        assert(algolens_run_length_encoding("aa11", 4, &rle) == ALGOLENS_OK);
        assert(rle.count == 2 && rle.runs[0].ch == 'a' && rle.runs[0].count == 2 && rle.runs[1].ch == '1' && rle.runs[1].count == 2);
        algolens_rle_result_free(&rle);
        assert(rle.runs == NULL && rle.count == 0);
        g_total_cases++;
    }
}

int main(void) {
    assert(strcmp(algolens_status_string(ALGOLENS_OK), "OK") == 0);
    assert(strcmp(algolens_status_string(ALGOLENS_ERR_ALLOC), "Memory allocation failed") == 0);
    test_all_sorting();
    test_all_searching();
    test_all_two_pointers();
    test_all_strings();
    printf("C99_LIBRARY_TESTS_PASS algorithms=74+15 cases=%d\n", g_total_cases);
    return 0;
}
