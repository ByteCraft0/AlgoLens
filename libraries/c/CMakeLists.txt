cmake_minimum_required(VERSION 3.16)
project(algolens_c VERSION 5.0.0 LANGUAGES C)

set(CMAKE_C_STANDARD 99)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

set(ALGOLENS_C_SOURCES
    src/sliding_window/maximum_sum_subarray_k.c
    src/sliding_window/maximum_average_subarray.c
    src/sliding_window/first_negative_in_window.c
    src/sliding_window/count_distinct_in_window.c
    src/sliding_window/sliding_window_maximum.c
    src/sliding_window/sliding_window_minimum.c
    src/sliding_window/minimum_size_subarray_sum.c
    src/sliding_window/maximum_consecutive_ones_iii.c
    src/sliding_window/fruit_into_baskets.c
    src/sliding_window/longest_substring_without_repeating.c
    src/sliding_window/longest_substring_k_distinct.c
    src/sliding_window/minimum_window_substring.c
    src/sliding_window/longest_repeating_character_replacement.c
    src/sliding_window/permutation_in_string.c
    src/sliding_window/find_all_anagrams.c
    src/common.c
    src/sorting/bubble_sort.c
    src/sorting/selection_sort.c
    src/sorting/insertion_sort.c
    src/sorting/merge_sort.c
    src/sorting/quick_sort_lomuto.c
    src/sorting/quick_sort_hoare.c
    src/sorting/heap_sort.c
    src/sorting/shell_sort.c
    src/sorting/counting_sort.c
    src/sorting/radix_sort.c
    src/sorting/bucket_sort.c
    src/sorting/cocktail_shaker_sort.c
    src/sorting/comb_sort.c
    src/sorting/gnome_sort.c
    src/sorting/cycle_sort.c
    src/sorting/pigeonhole_sort.c
    src/sorting/tim_sort.c
    src/sorting/intro_sort.c
    src/sorting/quick_sort_three_way.c
    src/sorting/quick_sort_randomized.c
    src/sorting/bitonic_sort.c
    src/sorting/odd_even_sort.c
    src/sorting/pancake_sort.c
    src/sorting/strand_sort.c
    src/sorting/tree_sort.c
    src/searching/linear_search.c
    src/searching/sentinel_linear_search.c
    src/searching/binary_search_iterative.c
    src/searching/binary_search_recursive.c
    src/searching/jump_search.c
    src/searching/interpolation_search.c
    src/searching/exponential_search.c
    src/searching/fibonacci_search.c
    src/searching/ternary_search.c
    src/searching/uniform_binary_search.c
    src/searching/meta_binary_search.c
    src/searching/galloping_search.c
    src/searching/block_search.c
    src/searching/first_occurrence_search.c
    src/searching/last_occurrence_search.c
    src/searching/lower_bound.c
    src/searching/upper_bound.c
    src/searching/rotated_array_search.c
    src/searching/nearly_sorted_array_search.c
    src/searching/sorted_matrix_search.c
    src/two_pointers/pair_with_target_sum.c
    src/two_pointers/container_with_most_water.c
    src/two_pointers/trapping_rain_water.c
    src/two_pointers/reverse_array.c
    src/two_pointers/sorted_squares.c
    src/two_pointers/remove_duplicates_sorted_array.c
    src/two_pointers/remove_element.c
    src/two_pointers/move_zeroes.c
    src/two_pointers/merge_two_sorted_arrays.c
    src/two_pointers/intersection_sorted_arrays.c
    src/two_pointers/three_sum.c
    src/two_pointers/four_sum.c
    src/two_pointers/dutch_national_flag.c
    src/two_pointers/partition_array.c
    src/strings/naive_pattern_matching.c
    src/strings/knuth_morris_pratt.c
    src/strings/rabin_karp.c
    src/strings/z_algorithm.c
    src/strings/boyer_moore.c
    src/strings/horspool.c
    src/strings/finite_automaton_pattern_matching.c
    src/strings/manachers_algorithm.c
    src/strings/longest_common_prefix.c
    src/strings/longest_palindromic_substring.c
    src/strings/string_rotation.c
    src/strings/string_periodicity.c
    src/strings/run_length_encoding.c
    src/strings/string_anagram_checking.c
    src/strings/isomorphic_strings.c
    src/data_structures/singly_linked_list_traversal.c
    src/data_structures/singly_linked_list_insert_beginning.c
    src/data_structures/singly_linked_list_insert_end.c
    src/data_structures/singly_linked_list_insert_position.c
    src/data_structures/singly_linked_list_deletion.c
    src/data_structures/singly_linked_list_searching.c
    src/data_structures/doubly_linked_list_insertion.c
    src/data_structures/doubly_linked_list_deletion.c
    src/data_structures/doubly_linked_list_traversal.c
    src/data_structures/doubly_linked_list_reversal.c
    src/data_structures/circular_linked_list_insertion.c
    src/data_structures/circular_linked_list_deletion.c
    src/data_structures/circular_linked_list_traversal.c
    src/data_structures/array_stack.c
    src/data_structures/linked_stack.c
    src/data_structures/balanced_parentheses.c
    src/data_structures/postfix_evaluation.c
    src/data_structures/array_queue.c
    src/data_structures/linked_queue.c
    src/data_structures/circular_queue.c
    src/data_structures/queue_using_stacks.c
    src/data_structures/array_deque.c
    src/data_structures/linked_deque.c
    src/data_structures/floyd_cycle_detection.c
    src/data_structures/singly_linked_list_reversal.c
    src/trees_hashing/binary_tree_preorder.c
    src/trees_hashing/binary_tree_inorder.c
    src/trees_hashing/binary_tree_postorder.c
    src/trees_hashing/binary_tree_level_order.c
    src/trees_hashing/binary_tree_height.c
    src/trees_hashing/binary_tree_diameter.c
    src/trees_hashing/bst_insertion.c
    src/trees_hashing/bst_deletion.c
    src/trees_hashing/bst_searching.c
    src/trees_hashing/bst_validation.c
    src/trees_hashing/avl_tree_insertion.c
    src/trees_hashing/avl_tree_deletion.c
    src/trees_hashing/red_black_tree_insertion.c
    src/trees_hashing/min_heap.c
    src/trees_hashing/max_heap.c
    src/trees_hashing/priority_queue.c
    src/trees_hashing/trie_insertion.c
    src/trees_hashing/trie_searching.c
    src/trees_hashing/trie_prefix_matching.c
    src/trees_hashing/segment_tree.c
    src/trees_hashing/fenwick_tree.c
    src/trees_hashing/hash_separate_chaining.c
    src/trees_hashing/hash_linear_probing.c
    src/trees_hashing/hash_quadratic_probing.c
    src/trees_hashing/hash_double_hashing.c
    src/graphs/graphs.c
    src/advanced/advanced.c
)

add_library(algolens STATIC ${ALGOLENS_C_SOURCES})
target_include_directories(algolens
    PUBLIC
        ${CMAKE_CURRENT_SOURCE_DIR}/include
)

if(MSVC)
    target_compile_options(algolens PRIVATE /W3)
else()
    target_compile_options(algolens PRIVATE -std=c99 -Wall -Wextra -Werror -pedantic)
endif()

find_library(MATH_LIBRARY m)
if(MATH_LIBRARY)
    target_link_libraries(algolens PUBLIC ${MATH_LIBRARY})
endif()

include(CTest)

add_executable(test_algolens tests/test_algolens.c)
target_link_libraries(test_algolens PRIVATE algolens)
if(NOT MSVC)
    target_compile_options(test_algolens PRIVATE -std=c99 -Wall -Wextra -Werror -pedantic)
endif()
add_test(NAME algolens_c_tests COMMAND test_algolens)

add_executable(example_basic_usage examples/basic_usage.c)
target_link_libraries(example_basic_usage PRIVATE algolens)
add_test(NAME example_basic_usage COMMAND example_basic_usage)
if(NOT MSVC)
    target_compile_options(example_basic_usage PRIVATE -std=c99 -Wall -Wextra -Werror -pedantic)
endif()

add_executable(benchmark_c benchmarks/benchmark_c.c)
target_link_libraries(benchmark_c PRIVATE algolens)
if(NOT MSVC)
    target_compile_options(benchmark_c PRIVATE -std=c99 -Wall -Wextra -Werror -pedantic)
endif()

if(BUILD_TESTING)
    find_package(Python3 REQUIRED COMPONENTS Interpreter)
    set(WINDOW_FIXTURE_SOURCE "${CMAKE_CURRENT_BINARY_DIR}/test_sliding_window.c")
    add_custom_command(OUTPUT "${WINDOW_FIXTURE_SOURCE}"
        COMMAND "${Python3_EXECUTABLE}" "${CMAKE_CURRENT_SOURCE_DIR}/../../scripts/sliding-window-fixtures.py"
                c "${WINDOW_FIXTURE_SOURCE}"
        DEPENDS ../../scripts/sliding-window-fixtures.py ../contracts/algorithms.json ../contracts/fixtures.json
        VERBATIM)
    add_executable(test_sliding_window "${WINDOW_FIXTURE_SOURCE}")
    target_link_libraries(test_sliding_window PRIVATE algolens)
    add_test(NAME sliding_window_fixtures COMMAND test_sliding_window)

    set(STRING_FIXTURE_SOURCE "${CMAKE_CURRENT_BINARY_DIR}/test_strings.c")
    add_custom_command(OUTPUT "${STRING_FIXTURE_SOURCE}"
        COMMAND "${Python3_EXECUTABLE}" "${CMAKE_CURRENT_SOURCE_DIR}/../../scripts/string-fixtures.py"
                c "${STRING_FIXTURE_SOURCE}"
        DEPENDS ../../scripts/string-fixtures.py ../contracts/algorithms.json ../contracts/fixtures.json
        VERBATIM)
    add_executable(test_strings "${STRING_FIXTURE_SOURCE}")
    target_link_libraries(test_strings PRIVATE algolens)
    add_test(NAME string_fixtures COMMAND test_strings)
endif()
