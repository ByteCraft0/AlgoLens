/* These tests exercise the library inside assertions in every build configuration. */
#ifdef NDEBUG
#undef NDEBUG
#endif

/* Guard against Windows DELETE macro collision with public C++ headers. */
#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#endif
#ifndef DELETE
#define DELETE (0x00010000L)
#endif

#include "algolens/algolens.hpp"
#include <algorithm>
#include <cassert>
#include <iostream>
#include <random>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

static int g_cases = 0;

using SortFn = void (*)(std::vector<int>&);
using SearchFn = int (*)(const std::vector<int>&, int);

static void run_sort_suite(SortFn fn, bool bounded_range = false, bool non_neg = false) {
    std::vector<std::vector<int>> cases = {
        {},
        {42},
        {1, 2, 3, 4, 5, 6},
        {6, 5, 4, 3, 2, 1},
        {4, 2, 4, 1, 2, 4, 1},
        {9, 9, 9, 9, 9},
    };
    if (!non_neg) {
        cases.push_back({-20, 15, 0, -5, 12, -20});
    } else {
        cases.push_back({170, 45, 75, 90, 802, 24, 2, 66});
    }
    if (!bounded_range && !non_neg) {
        cases.push_back({100000, -100000, 0, 500, -500});
    }
    for (const auto& inp : cases) {
        std::vector<int> a = inp;
        std::vector<int> exp = inp;
        std::sort(exp.begin(), exp.end());
        fn(a);
        assert(a == exp);
        fn(a); // repeated invocation idempotence
        assert(a == exp);
        g_cases++;
    }
}

static void run_exact_search_suite(SearchFn fn, bool unsorted = false) {
    assert(fn({}, 5) == -1);
    assert(fn({42}, 42) == 0);
    assert(fn({42}, 7) == -1);
    const std::vector<int> base = {-20, -5, 0, 9, 14, 21, 27, 34, 42, 81};
    assert(fn(base, -20) == 0);
    assert(fn(base, 27) == 6);
    assert(fn(base, 81) == 9);
    assert(fn(base, 35) == -1);
    const std::vector<int> dup = {7, 7, 7, 7, 7};
    int dh = fn(dup, 7);
    assert(dh >= 0 && dh < 5);
    g_cases += 8;
    if (unsorted) {
        const std::vector<int> us = {42, 9, -20, 81, 0, 14, 27, -5, 34, 21};
        assert(fn(us, 27) == 6);
        g_cases++;
    }
}

static void bucket_default(std::vector<int>& a) {
    algolens::sorting::bucket_sort(a);
}

static void randomized_default(std::vector<int>& a) {
    algolens::sorting::randomized_quick_sort(a);
}

static void jump_default(const std::vector<int>& a, int t) {
    (void)algolens::searching::jump_search(a, t);
}

static int jump_wrap(const std::vector<int>& a, int t) {
    return algolens::searching::jump_search(a, t);
}

static int galloping_wrap(const std::vector<int>& a, int t) {
    return algolens::searching::galloping_search(a, t);
}

static int block_wrap(const std::vector<int>& a, int t) {
    return algolens::searching::block_search(a, t);
}

template <typename Fn>
static void expect_invalid_arg(Fn fn) {
    bool caught = false;
    try {
        fn();
    } catch (const std::invalid_argument&) {
        caught = true;
    }
    assert(caught);
    g_cases++;
}

int main() {
    assert(std::string(algolens::version()) == "5.0.0");
    (void)jump_default;

    using namespace algolens;
    // Sorting (25)
    run_sort_suite(sorting::bubble_sort);
    run_sort_suite(sorting::selection_sort);
    run_sort_suite(sorting::insertion_sort);
    run_sort_suite(sorting::merge_sort);
    run_sort_suite(sorting::quick_sort_lomuto);
    run_sort_suite(sorting::quick_sort_hoare);
    run_sort_suite(sorting::heap_sort);
    run_sort_suite(sorting::shell_sort);
    run_sort_suite(sorting::counting_sort, true, false);
    run_sort_suite(sorting::radix_sort, false, true);
    run_sort_suite(bucket_default);
    run_sort_suite(sorting::cocktail_shaker_sort);
    run_sort_suite(sorting::comb_sort);
    run_sort_suite(sorting::gnome_sort);
    run_sort_suite(sorting::cycle_sort);
    run_sort_suite(sorting::pigeonhole_sort, true, false);
    run_sort_suite(sorting::tim_sort);
    run_sort_suite(sorting::intro_sort);
    run_sort_suite(sorting::three_way_quick_sort);
    run_sort_suite(randomized_default);
    run_sort_suite(sorting::odd_even_sort);
    run_sort_suite(sorting::pancake_sort);
    run_sort_suite(sorting::strand_sort);
    run_sort_suite(sorting::tree_sort);

    // Randomized Quick Sort explicit mt19937 overload
    {
        std::mt19937 rng(99u);
        std::vector<int> a = {5, -1, 3, 5, 0};
        sorting::randomized_quick_sort(a, rng);
        assert((a == std::vector<int>{-1, 0, 3, 5, 5}));
        g_cases++;
    }

    // Bitonic Sort
    {
        std::vector<int> e;
        sorting::bitonic_sort(e);
        assert(e.empty());
        std::vector<int> b = {-12, 8, 0, -12, 19, -5, 3, 8};
        sorting::bitonic_sort(b);
        assert((b == std::vector<int>{-12, -12, -5, 0, 3, 8, 8, 19}));
        g_cases += 2;
        expect_invalid_arg([]() { std::vector<int> bad = {3, 1, 2}; sorting::bitonic_sort(bad); });
    }

    // Sorting invalid domain guards
    expect_invalid_arg([]() { std::vector<int> neg = {5, -1, 3}; sorting::radix_sort(neg); });
    expect_invalid_arg([]() { std::vector<int> huge = {0, 50000}; sorting::counting_sort(huge); });
    expect_invalid_arg([]() { std::vector<int> huge = {0, 50000}; sorting::pigeonhole_sort(huge); });
    expect_invalid_arg([]() { std::vector<int> bkt = {3, 1, 2}; sorting::bucket_sort(bkt, 0); });

    // Searching (20)
    run_exact_search_suite(searching::linear_search, true);
    run_exact_search_suite(searching::sentinel_linear_search, true);
    run_exact_search_suite(searching::binary_search_iterative);
    run_exact_search_suite(searching::binary_search_recursive);
    run_exact_search_suite(jump_wrap);
    run_exact_search_suite(searching::interpolation_search);
    run_exact_search_suite(searching::exponential_search);
    run_exact_search_suite(searching::fibonacci_search);
    run_exact_search_suite(searching::ternary_search);
    run_exact_search_suite(searching::uniform_binary_search);
    run_exact_search_suite(searching::meta_binary_search);
    run_exact_search_suite(galloping_wrap);
    run_exact_search_suite(block_wrap);

    expect_invalid_arg([]() { (void)searching::jump_search({1, 2, 3}, 2, -1); });
    expect_invalid_arg([]() { (void)searching::block_search({1, 2, 3}, 2, -1); });

    {
        const std::vector<int> d = {2, 5, 5, 5, 8, 12, 12, 18, 25};
        assert(searching::first_occurrence_search({}, 5) == -1);
        assert(searching::first_occurrence_search(d, 5) == 1);
        assert(searching::first_occurrence_search(d, 99) == -1);
        assert(searching::last_occurrence_search({}, 5) == -1);
        assert(searching::last_occurrence_search(d, 5) == 3);
        assert(searching::last_occurrence_search(d, 99) == -1);
        assert(searching::lower_bound({}, 5) == 0);
        assert(searching::lower_bound(d, 5) == 1);
        assert(searching::lower_bound(d, 99) == 9);
        assert(searching::upper_bound({}, 5) == 0);
        assert(searching::upper_bound(d, 5) == 4);
        assert(searching::upper_bound(d, 99) == 9);

        const std::vector<int> rot = {34, 42, 56, 68, 81, 3, 9, 14, 21, 27};
        assert(searching::rotated_array_search(rot, 14) == 7);
        assert(searching::rotated_array_search(rot, 50) == -1);
        const std::vector<int> ns = {10, 3, 40, 20, 50, 80, 70};
        assert(searching::nearly_sorted_array_search(ns, 40) == 2);
        assert(searching::nearly_sorted_array_search(ns, 35) == -1);

        const std::vector<std::vector<int>> mat = {
            {10, 20, 30, 40}, {15, 25, 35, 45}, {27, 29, 37, 48}, {32, 33, 39, 50}
        };
        assert((searching::sorted_matrix_search(mat, 29) == std::pair<int, int>{2, 1}));
        assert((searching::sorted_matrix_search(mat, 26) == std::pair<int, int>{-1, -1}));
        assert((searching::sorted_matrix_search({}, 5) == std::pair<int, int>{-1, -1}));
        g_cases += 19;
        expect_invalid_arg([]() {
            (void)searching::sorted_matrix_search({{1, 2}, {3}}, 2);
        });
    }

    // Two Pointers (14)
    {
        assert((two_pointers::pair_with_target_sum({-4, -1, 2, 5, 7, 11, 15}, 10) == std::pair<int, int>{1, 5}));
        assert((two_pointers::pair_with_target_sum({2000000000, 2000000000}, 4000000000LL) == std::pair<int, int>{0, 1}));
        assert(two_pointers::container_with_most_water({1, 8, 6, 2, 5, 4, 8, 3, 7}) == 49LL);
        assert(two_pointers::container_with_most_water({1000000000, 1, 1, 1000000000}) == 3000000000LL);
        expect_invalid_arg([]() { (void)two_pointers::container_with_most_water({1, -2, 3}); });

        assert(two_pointers::trapping_rain_water({0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}) == 6LL);
        expect_invalid_arg([]() { (void)two_pointers::trapping_rain_water({3, -1, 3}); });

        std::vector<int> rev = {10, 20, 30, 40};
        two_pointers::reverse_array(rev);
        assert((rev == std::vector<int>{40, 30, 20, 10}));

        auto sq = two_pointers::sorted_squares({-10000000, -3, 0, 2, 10000000});
        assert(sq.size() == 5 && sq[0] == 0LL && sq[4] == 100000000000000LL);

        std::vector<int> dup = {1, 1, 2, 2, 2, 5};
        assert(two_pointers::remove_duplicates_sorted_array(dup) == 3 && dup[2] == 5);

        std::vector<int> rem = {3, 2, 2, 3, 4};
        assert(two_pointers::remove_element(rem, 3) == 3 && rem[2] == 4);

        std::vector<int> mz = {0, 1, 0, 3, 12};
        two_pointers::move_zeroes(mz);
        assert((mz == std::vector<int>{1, 3, 12, 0, 0}));

        assert((two_pointers::merge_two_sorted_arrays({1, 4, 7}, {2, 4, 8}) == std::vector<int>{1, 2, 4, 4, 7, 8}));
        assert((two_pointers::intersection_sorted_arrays({1, 2, 2, 4, 6}, {2, 2, 3, 4, 8}) == std::vector<int>{2, 2, 4}));
        assert(two_pointers::three_sum({-1, 0, 1, 2, -1, -4}, 0).size() == 2);
        assert(two_pointers::three_sum({2000000000, 2000000000, -1000000000}, 3000000000LL).size() == 1);
        assert(two_pointers::four_sum({1, 0, -1, 0, -2, 2}, 0).size() == 3);

        std::vector<int> dnf = {2, 0, 2, 1, 1, 0};
        two_pointers::dutch_national_flag(dnf);
        assert((dnf == std::vector<int>{0, 0, 1, 1, 2, 2}));
        expect_invalid_arg([]() { std::vector<int> bad = {0, 3, 1}; two_pointers::dutch_national_flag(bad); });

        std::vector<int> part = {9, 3, 7, 1, 8, 2, 5, 4};
        int b = two_pointers::partition_array(part, 5);
        assert(b == 4);
        for (int i = 0; i < b; i++) assert(part[i] < 5);
        for (int i = b; i < 8; i++) assert(part[i] >= 5);
        g_cases += 17;
    }

    {
        using namespace algolens::strings;
        assert((knuth_morris_pratt("aaaaa", "aaa") == std::vector<int>{0, 1, 2}));
        assert(manachers_algorithm("babad").substring == "bab");
        assert(longest_common_prefix({"flower", "flow", "flight"}) == "fl");
        assert(string_rotation("waterbottle", "erbottlewat"));
        assert(string_periodicity("ababab").repetitions == 3);
        assert(run_length_encoding("aa11").size() == 2);
        assert(string_anagram_checking("listen", "silent"));
        assert(isomorphic_strings("paper", "title"));
        g_cases += 8;
    }

    {
        using namespace algolens::trees_hashing;
        auto bst_res = bst_deletion({50, 30, 70}, {{ThOpKind::DELETE_KEY, 30, 0}});
        assert(bst_res.last_op_ok && bst_res.values == std::vector<int>({50, 70}));
        auto hash_res = hash_linear_probing(7, {
            {ThOpKind::INSERT, 10, 0},
            {ThOpKind::DELETE_KEY, 10, 0},
            {ThOpKind::SEARCH, 10, 0},
        });
        assert(hash_res.last_op_ok && !hash_res.found && hash_res.last_value == 0);
        g_cases += 2;
    }

    std::cout << "CPP17_LIBRARY_TESTS_PASS algorithms=74+15 cases=" << g_cases << "\n";
    return 0;
}
