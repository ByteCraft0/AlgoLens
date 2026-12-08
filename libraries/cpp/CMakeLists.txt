cmake_minimum_required(VERSION 3.16)
project(algolens_cpp VERSION 5.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

set(ALGOLENS_CPP_SOURCES
    src/sliding_window/maximum_sum_subarray_k.cpp
    src/sliding_window/maximum_average_subarray.cpp
    src/sliding_window/first_negative_in_window.cpp
    src/sliding_window/count_distinct_in_window.cpp
    src/sliding_window/sliding_window_maximum.cpp
    src/sliding_window/sliding_window_minimum.cpp
    src/sliding_window/minimum_size_subarray_sum.cpp
    src/sliding_window/maximum_consecutive_ones_iii.cpp
    src/sliding_window/fruit_into_baskets.cpp
    src/sliding_window/longest_substring_without_repeating.cpp
    src/sliding_window/longest_substring_k_distinct.cpp
    src/sliding_window/minimum_window_substring.cpp
    src/sliding_window/longest_repeating_character_replacement.cpp
    src/sliding_window/permutation_in_string.cpp
    src/sliding_window/find_all_anagrams.cpp
    src/sorting/bubble_sort.cpp
    src/sorting/selection_sort.cpp
    src/sorting/insertion_sort.cpp
    src/sorting/merge_sort.cpp
    src/sorting/quick_sort_lomuto.cpp
    src/sorting/quick_sort_hoare.cpp
    src/sorting/heap_sort.cpp
    src/sorting/shell_sort.cpp
    src/sorting/counting_sort.cpp
    src/sorting/radix_sort.cpp
    src/sorting/bucket_sort.cpp
    src/sorting/cocktail_shaker_sort.cpp
    src/sorting/comb_sort.cpp
    src/sorting/gnome_sort.cpp
    src/sorting/cycle_sort.cpp
    src/sorting/pigeonhole_sort.cpp
    src/sorting/tim_sort.cpp
    src/sorting/intro_sort.cpp
    src/sorting/quick_sort_three_way.cpp
    src/sorting/quick_sort_randomized.cpp
    src/sorting/bitonic_sort.cpp
    src/sorting/odd_even_sort.cpp
    src/sorting/pancake_sort.cpp
    src/sorting/strand_sort.cpp
    src/sorting/tree_sort.cpp
    src/searching/linear_search.cpp
    src/searching/sentinel_linear_search.cpp
    src/searching/binary_search_iterative.cpp
    src/searching/binary_search_recursive.cpp
    src/searching/jump_search.cpp
    src/searching/interpolation_search.cpp
    src/searching/exponential_search.cpp
    src/searching/fibonacci_search.cpp
    src/searching/ternary_search.cpp
    src/searching/uniform_binary_search.cpp
    src/searching/meta_binary_search.cpp
    src/searching/galloping_search.cpp
    src/searching/block_search.cpp
    src/searching/first_occurrence_search.cpp
    src/searching/last_occurrence_search.cpp
    src/searching/lower_bound.cpp
    src/searching/upper_bound.cpp
    src/searching/rotated_array_search.cpp
    src/searching/nearly_sorted_array_search.cpp
    src/searching/sorted_matrix_search.cpp
    src/two_pointers/pair_with_target_sum.cpp
    src/two_pointers/container_with_most_water.cpp
    src/two_pointers/trapping_rain_water.cpp
    src/two_pointers/reverse_array.cpp
    src/two_pointers/sorted_squares.cpp
    src/two_pointers/remove_duplicates_sorted_array.cpp
    src/two_pointers/remove_element.cpp
    src/two_pointers/move_zeroes.cpp
    src/two_pointers/merge_two_sorted_arrays.cpp
    src/two_pointers/intersection_sorted_arrays.cpp
    src/two_pointers/three_sum.cpp
    src/two_pointers/four_sum.cpp
    src/two_pointers/dutch_national_flag.cpp
    src/two_pointers/partition_array.cpp
    src/strings/naive_pattern_matching.cpp
    src/strings/knuth_morris_pratt.cpp
    src/strings/rabin_karp.cpp
    src/strings/z_algorithm.cpp
    src/strings/boyer_moore.cpp
    src/strings/horspool.cpp
    src/strings/finite_automaton_pattern_matching.cpp
    src/strings/manachers_algorithm.cpp
    src/strings/longest_common_prefix.cpp
    src/strings/longest_palindromic_substring.cpp
    src/strings/string_rotation.cpp
    src/strings/string_periodicity.cpp
    src/strings/run_length_encoding.cpp
    src/strings/string_anagram_checking.cpp
    src/strings/isomorphic_strings.cpp
    src/data_structures/singly_linked_list_traversal.cpp
    src/data_structures/singly_linked_list_insert_beginning.cpp
    src/data_structures/singly_linked_list_insert_end.cpp
    src/data_structures/singly_linked_list_insert_position.cpp
    src/data_structures/singly_linked_list_deletion.cpp
    src/data_structures/singly_linked_list_searching.cpp
    src/data_structures/doubly_linked_list_insertion.cpp
    src/data_structures/doubly_linked_list_deletion.cpp
    src/data_structures/doubly_linked_list_traversal.cpp
    src/data_structures/doubly_linked_list_reversal.cpp
    src/data_structures/circular_linked_list_insertion.cpp
    src/data_structures/circular_linked_list_deletion.cpp
    src/data_structures/circular_linked_list_traversal.cpp
    src/data_structures/array_stack.cpp
    src/data_structures/linked_stack.cpp
    src/data_structures/balanced_parentheses.cpp
    src/data_structures/postfix_evaluation.cpp
    src/data_structures/array_queue.cpp
    src/data_structures/linked_queue.cpp
    src/data_structures/circular_queue.cpp
    src/data_structures/queue_using_stacks.cpp
    src/data_structures/array_deque.cpp
    src/data_structures/linked_deque.cpp
    src/data_structures/floyd_cycle_detection.cpp
    src/data_structures/singly_linked_list_reversal.cpp
    src/trees_hashing/binary_tree_preorder.cpp
    src/trees_hashing/binary_tree_inorder.cpp
    src/trees_hashing/binary_tree_postorder.cpp
    src/trees_hashing/binary_tree_level_order.cpp
    src/trees_hashing/binary_tree_height.cpp
    src/trees_hashing/binary_tree_diameter.cpp
    src/trees_hashing/bst_insertion.cpp
    src/trees_hashing/bst_deletion.cpp
    src/trees_hashing/bst_searching.cpp
    src/trees_hashing/bst_validation.cpp
    src/trees_hashing/avl_tree_insertion.cpp
    src/trees_hashing/avl_tree_deletion.cpp
    src/trees_hashing/red_black_tree_insertion.cpp
    src/trees_hashing/min_heap.cpp
    src/trees_hashing/max_heap.cpp
    src/trees_hashing/priority_queue.cpp
    src/trees_hashing/trie_insertion.cpp
    src/trees_hashing/trie_searching.cpp
    src/trees_hashing/trie_prefix_matching.cpp
    src/trees_hashing/segment_tree.cpp
    src/trees_hashing/fenwick_tree.cpp
    src/trees_hashing/hash_separate_chaining.cpp
    src/trees_hashing/hash_linear_probing.cpp
    src/trees_hashing/hash_quadratic_probing.cpp
    src/trees_hashing/hash_double_hashing.cpp
    src/graphs/graphs.cpp
    src/advanced/advanced.cpp
)

add_library(algolens_cpp STATIC ${ALGOLENS_CPP_SOURCES})
target_include_directories(algolens_cpp
    PUBLIC
        ${CMAKE_CURRENT_SOURCE_DIR}/include
)

if(MSVC)
    target_compile_options(algolens_cpp PRIVATE /W3)
else()
    target_compile_options(algolens_cpp PRIVATE -std=c++17 -Wall -Wextra -Werror -pedantic)
endif()

include(CTest)

add_executable(test_algolens_cpp tests/test_algolens_cpp.cpp)
target_link_libraries(test_algolens_cpp PRIVATE algolens_cpp)
if(NOT MSVC)
    target_compile_options(test_algolens_cpp PRIVATE -std=c++17 -Wall -Wextra -Werror -pedantic)
endif()
add_test(NAME algolens_cpp_tests COMMAND test_algolens_cpp)

add_executable(example_basic_usage_cpp examples/basic_usage.cpp)
target_link_libraries(example_basic_usage_cpp PRIVATE algolens_cpp)
add_test(NAME example_basic_usage_cpp COMMAND example_basic_usage_cpp)
if(NOT MSVC)
    target_compile_options(example_basic_usage_cpp PRIVATE -std=c++17 -Wall -Wextra -Werror -pedantic)
endif()

add_executable(benchmark_cpp benchmarks/benchmark_cpp.cpp)
target_link_libraries(benchmark_cpp PRIVATE algolens_cpp)
if(NOT MSVC)
    target_compile_options(benchmark_cpp PRIVATE -std=c++17 -Wall -Wextra -Werror -pedantic)
endif()

if(BUILD_TESTING)
    find_package(Python3 REQUIRED COMPONENTS Interpreter)
    set(WINDOW_FIXTURE_SOURCE "${CMAKE_CURRENT_BINARY_DIR}/test_sliding_window.cpp")
    add_custom_command(OUTPUT "${WINDOW_FIXTURE_SOURCE}"
        COMMAND "${Python3_EXECUTABLE}" "${CMAKE_CURRENT_SOURCE_DIR}/../../scripts/sliding-window-fixtures.py"
                cpp "${WINDOW_FIXTURE_SOURCE}"
        DEPENDS ../../scripts/sliding-window-fixtures.py ../contracts/algorithms.json ../contracts/fixtures.json
        VERBATIM)
    add_executable(test_sliding_window "${WINDOW_FIXTURE_SOURCE}")
    target_link_libraries(test_sliding_window PRIVATE algolens_cpp)
    add_test(NAME sliding_window_fixtures COMMAND test_sliding_window)

    set(STRING_FIXTURE_SOURCE "${CMAKE_CURRENT_BINARY_DIR}/test_strings.cpp")
    add_custom_command(OUTPUT "${STRING_FIXTURE_SOURCE}"
        COMMAND "${Python3_EXECUTABLE}" "${CMAKE_CURRENT_SOURCE_DIR}/../../scripts/string-fixtures.py"
                cpp "${STRING_FIXTURE_SOURCE}"
        DEPENDS ../../scripts/string-fixtures.py ../contracts/algorithms.json ../contracts/fixtures.json
        VERBATIM)
    add_executable(test_strings "${STRING_FIXTURE_SOURCE}")
    target_link_libraries(test_strings PRIVATE algolens_cpp)
    add_test(NAME string_fixtures COMMAND test_strings)
endif()
