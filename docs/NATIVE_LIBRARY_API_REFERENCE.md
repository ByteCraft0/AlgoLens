# AlgoLens Native Library API Reference (v1.4.0)

Authoritative reference for all **89** algorithms exposed across the standalone **C99**, **C++17**, **Python 3**, **Java 17**, and **JavaScript ESM** libraries.

## Common Cross-Language Conventions

- **C99 (`libraries/c/include/algolens/algolens.h`):** All public functions return `algolens_status_t` (`ALGOLENS_OK = 0`, `ALGOLENS_ERR_NULL = 1`, `ALGOLENS_ERR_INVALID_ARG = 2`, `ALGOLENS_ERR_INVALID_DOMAIN = 3`, `ALGOLENS_ERR_OVERFLOW = 4`, `ALGOLENS_ERR_ALLOC = 5`). Heap-allocated results (`algolens_int_array_t`, `algolens_long_array_t`, `algolens_tuples3_t`, `algolens_tuples4_t`) must be released via `algolens_*_free()`.
- **C++17 (`libraries/cpp/include/algolens/algolens.hpp`):** Organized under `algolens::sorting`, `algolens::searching`, and `algolens::two_pointers`. Uses RAII containers (`std::vector`), `const` references for non-mutating inputs, and throws `std::invalid_argument` / `std::length_error` on invalid inputs.
- **Python 3 (`libraries/python/algolens/`):** Organized under `algolens.sorting`, `algolens.searching`, and `algolens.two_pointers`. Raises `TypeError` on invalid types and `AlgoLensError` (`ValueError` subclass) on domain violations.
- **Java 17 (`libraries/java/src/org/algolens/`):** Static facades `SortingAlgorithms`, `SearchingAlgorithms`, and `TwoPointerAlgorithms` under `org.algolens.{sorting,searching,twopointers}`. Throws `AlgoLensException` (`IllegalArgumentException` subclass) on null or domain violations.
- **JavaScript ESM (`libraries/javascript/src/index.js`):** Named exports plus subpath exports (`./sorting`, `./searching`, `./two-pointers`, `./contracts`). Throws `AlgoLensError` on invalid types or domain violations.

---

## 59-Algorithm Public API Index

| # | ID | Category | C99 | C++17 | Python 3 | Java 17 | JavaScript ESM |
|---:|---|---|---|---|---|---|---|
| 1 | `bubble-sort` | sorting | `algolens_bubble_sort` | `algolens::sorting::bubble_sort` | `algolens.sorting.bubble_sort` | `org.algolens.sorting.SortingAlgorithms#bubbleSort` | `bubbleSort` |
| 2 | `selection-sort` | sorting | `algolens_selection_sort` | `algolens::sorting::selection_sort` | `algolens.sorting.selection_sort` | `org.algolens.sorting.SortingAlgorithms#selectionSort` | `selectionSort` |
| 3 | `insertion-sort` | sorting | `algolens_insertion_sort` | `algolens::sorting::insertion_sort` | `algolens.sorting.insertion_sort` | `org.algolens.sorting.SortingAlgorithms#insertionSort` | `insertionSort` |
| 4 | `merge-sort` | sorting | `algolens_merge_sort` | `algolens::sorting::merge_sort` | `algolens.sorting.merge_sort` | `org.algolens.sorting.SortingAlgorithms#mergeSort` | `mergeSort` |
| 5 | `quick-sort-lomuto` | sorting | `algolens_quick_sort_lomuto` | `algolens::sorting::quick_sort_lomuto` | `algolens.sorting.quick_sort_lomuto` | `org.algolens.sorting.SortingAlgorithms#quickSortLomuto` | `quickSortLomuto` |
| 6 | `quick-sort-hoare` | sorting | `algolens_quick_sort_hoare` | `algolens::sorting::quick_sort_hoare` | `algolens.sorting.quick_sort_hoare` | `org.algolens.sorting.SortingAlgorithms#quickSortHoare` | `quickSortHoare` |
| 7 | `heap-sort` | sorting | `algolens_heap_sort` | `algolens::sorting::heap_sort` | `algolens.sorting.heap_sort` | `org.algolens.sorting.SortingAlgorithms#heapSort` | `heapSort` |
| 8 | `shell-sort` | sorting | `algolens_shell_sort` | `algolens::sorting::shell_sort` | `algolens.sorting.shell_sort` | `org.algolens.sorting.SortingAlgorithms#shellSort` | `shellSort` |
| 9 | `counting-sort` | sorting | `algolens_counting_sort` | `algolens::sorting::counting_sort` | `algolens.sorting.counting_sort` | `org.algolens.sorting.SortingAlgorithms#countingSort` | `countingSort` |
| 10 | `radix-sort` | sorting | `algolens_radix_sort` | `algolens::sorting::radix_sort` | `algolens.sorting.radix_sort` | `org.algolens.sorting.SortingAlgorithms#radixSort` | `radixSort` |
| 11 | `bucket-sort` | sorting | `algolens_bucket_sort` | `algolens::sorting::bucket_sort` | `algolens.sorting.bucket_sort` | `org.algolens.sorting.SortingAlgorithms#bucketSort` | `bucketSort` |
| 12 | `cocktail-shaker-sort` | sorting | `algolens_cocktail_shaker_sort` | `algolens::sorting::cocktail_shaker_sort` | `algolens.sorting.cocktail_shaker_sort` | `org.algolens.sorting.SortingAlgorithms#cocktailShakerSort` | `cocktailShakerSort` |
| 13 | `comb-sort` | sorting | `algolens_comb_sort` | `algolens::sorting::comb_sort` | `algolens.sorting.comb_sort` | `org.algolens.sorting.SortingAlgorithms#combSort` | `combSort` |
| 14 | `gnome-sort` | sorting | `algolens_gnome_sort` | `algolens::sorting::gnome_sort` | `algolens.sorting.gnome_sort` | `org.algolens.sorting.SortingAlgorithms#gnomeSort` | `gnomeSort` |
| 15 | `cycle-sort` | sorting | `algolens_cycle_sort` | `algolens::sorting::cycle_sort` | `algolens.sorting.cycle_sort` | `org.algolens.sorting.SortingAlgorithms#cycleSort` | `cycleSort` |
| 16 | `pigeonhole-sort` | sorting | `algolens_pigeonhole_sort` | `algolens::sorting::pigeonhole_sort` | `algolens.sorting.pigeonhole_sort` | `org.algolens.sorting.SortingAlgorithms#pigeonholeSort` | `pigeonholeSort` |
| 17 | `tim-sort` | sorting | `algolens_tim_sort` | `algolens::sorting::tim_sort` | `algolens.sorting.tim_sort` | `org.algolens.sorting.SortingAlgorithms#timSort` | `timSort` |
| 18 | `intro-sort` | sorting | `algolens_intro_sort` | `algolens::sorting::intro_sort` | `algolens.sorting.intro_sort` | `org.algolens.sorting.SortingAlgorithms#introSort` | `introSort` |
| 19 | `three-way-quick-sort` | sorting | `algolens_three_way_quick_sort` | `algolens::sorting::three_way_quick_sort` | `algolens.sorting.three_way_quick_sort` | `org.algolens.sorting.SortingAlgorithms#threeWayQuickSort` | `threeWayQuickSort` |
| 20 | `randomized-quick-sort` | sorting | `algolens_randomized_quick_sort` | `algolens::sorting::randomized_quick_sort` | `algolens.sorting.randomized_quick_sort` | `org.algolens.sorting.SortingAlgorithms#randomizedQuickSort` | `randomizedQuickSort` |
| 21 | `bitonic-sort` | sorting | `algolens_bitonic_sort` | `algolens::sorting::bitonic_sort` | `algolens.sorting.bitonic_sort` | `org.algolens.sorting.SortingAlgorithms#bitonicSort` | `bitonicSort` |
| 22 | `odd-even-sort` | sorting | `algolens_odd_even_sort` | `algolens::sorting::odd_even_sort` | `algolens.sorting.odd_even_sort` | `org.algolens.sorting.SortingAlgorithms#oddEvenSort` | `oddEvenSort` |
| 23 | `pancake-sort` | sorting | `algolens_pancake_sort` | `algolens::sorting::pancake_sort` | `algolens.sorting.pancake_sort` | `org.algolens.sorting.SortingAlgorithms#pancakeSort` | `pancakeSort` |
| 24 | `strand-sort` | sorting | `algolens_strand_sort` | `algolens::sorting::strand_sort` | `algolens.sorting.strand_sort` | `org.algolens.sorting.SortingAlgorithms#strandSort` | `strandSort` |
| 25 | `tree-sort` | sorting | `algolens_tree_sort` | `algolens::sorting::tree_sort` | `algolens.sorting.tree_sort` | `org.algolens.sorting.SortingAlgorithms#treeSort` | `treeSort` |
| 26 | `linear-search` | searching | `algolens_linear_search` | `algolens::searching::linear_search` | `algolens.searching.linear_search` | `org.algolens.searching.SearchingAlgorithms#linearSearch` | `linearSearch` |
| 27 | `sentinel-linear-search` | searching | `algolens_sentinel_linear_search` | `algolens::searching::sentinel_linear_search` | `algolens.searching.sentinel_linear_search` | `org.algolens.searching.SearchingAlgorithms#sentinelLinearSearch` | `sentinelLinearSearch` |
| 28 | `binary-search-iterative` | searching | `algolens_binary_search_iterative` | `algolens::searching::binary_search_iterative` | `algolens.searching.binary_search_iterative` | `org.algolens.searching.SearchingAlgorithms#binarySearchIterative` | `binarySearchIterative` |
| 29 | `binary-search-recursive` | searching | `algolens_binary_search_recursive` | `algolens::searching::binary_search_recursive` | `algolens.searching.binary_search_recursive` | `org.algolens.searching.SearchingAlgorithms#binarySearchRecursive` | `binarySearchRecursive` |
| 30 | `jump-search` | searching | `algolens_jump_search` | `algolens::searching::jump_search` | `algolens.searching.jump_search` | `org.algolens.searching.SearchingAlgorithms#jumpSearch` | `jumpSearch` |
| 31 | `interpolation-search` | searching | `algolens_interpolation_search` | `algolens::searching::interpolation_search` | `algolens.searching.interpolation_search` | `org.algolens.searching.SearchingAlgorithms#interpolationSearch` | `interpolationSearch` |
| 32 | `exponential-search` | searching | `algolens_exponential_search` | `algolens::searching::exponential_search` | `algolens.searching.exponential_search` | `org.algolens.searching.SearchingAlgorithms#exponentialSearch` | `exponentialSearch` |
| 33 | `fibonacci-search` | searching | `algolens_fibonacci_search` | `algolens::searching::fibonacci_search` | `algolens.searching.fibonacci_search` | `org.algolens.searching.SearchingAlgorithms#fibonacciSearch` | `fibonacciSearch` |
| 34 | `ternary-search` | searching | `algolens_ternary_search` | `algolens::searching::ternary_search` | `algolens.searching.ternary_search` | `org.algolens.searching.SearchingAlgorithms#ternarySearch` | `ternarySearch` |
| 35 | `uniform-binary-search` | searching | `algolens_uniform_binary_search` | `algolens::searching::uniform_binary_search` | `algolens.searching.uniform_binary_search` | `org.algolens.searching.SearchingAlgorithms#uniformBinarySearch` | `uniformBinarySearch` |
| 36 | `meta-binary-search` | searching | `algolens_meta_binary_search` | `algolens::searching::meta_binary_search` | `algolens.searching.meta_binary_search` | `org.algolens.searching.SearchingAlgorithms#metaBinarySearch` | `metaBinarySearch` |
| 37 | `galloping-search` | searching | `algolens_galloping_search` | `algolens::searching::galloping_search` | `algolens.searching.galloping_search` | `org.algolens.searching.SearchingAlgorithms#gallopingSearch` | `gallopingSearch` |
| 38 | `block-search` | searching | `algolens_block_search` | `algolens::searching::block_search` | `algolens.searching.block_search` | `org.algolens.searching.SearchingAlgorithms#blockSearch` | `blockSearch` |
| 39 | `first-occurrence-search` | searching | `algolens_first_occurrence_search` | `algolens::searching::first_occurrence_search` | `algolens.searching.first_occurrence_search` | `org.algolens.searching.SearchingAlgorithms#firstOccurrenceSearch` | `firstOccurrenceSearch` |
| 40 | `last-occurrence-search` | searching | `algolens_last_occurrence_search` | `algolens::searching::last_occurrence_search` | `algolens.searching.last_occurrence_search` | `org.algolens.searching.SearchingAlgorithms#lastOccurrenceSearch` | `lastOccurrenceSearch` |
| 41 | `lower-bound` | searching | `algolens_lower_bound` | `algolens::searching::lower_bound` | `algolens.searching.lower_bound` | `org.algolens.searching.SearchingAlgorithms#lowerBound` | `lowerBound` |
| 42 | `upper-bound` | searching | `algolens_upper_bound` | `algolens::searching::upper_bound` | `algolens.searching.upper_bound` | `org.algolens.searching.SearchingAlgorithms#upperBound` | `upperBound` |
| 43 | `rotated-array-search` | searching | `algolens_rotated_array_search` | `algolens::searching::rotated_array_search` | `algolens.searching.rotated_array_search` | `org.algolens.searching.SearchingAlgorithms#rotatedArraySearch` | `rotatedArraySearch` |
| 44 | `nearly-sorted-array-search` | searching | `algolens_nearly_sorted_array_search` | `algolens::searching::nearly_sorted_array_search` | `algolens.searching.nearly_sorted_array_search` | `org.algolens.searching.SearchingAlgorithms#nearlySortedArraySearch` | `nearlySortedArraySearch` |
| 45 | `sorted-matrix-search` | searching | `algolens_sorted_matrix_search` | `algolens::searching::sorted_matrix_search` | `algolens.searching.sorted_matrix_search` | `org.algolens.searching.SearchingAlgorithms#sortedMatrixSearch` | `sortedMatrixSearch` |
| 46 | `pair-with-target-sum` | two-pointers | `algolens_pair_with_target_sum` | `algolens::two_pointers::pair_with_target_sum` | `algolens.two_pointers.pair_with_target_sum` | `org.algolens.twopointers.TwoPointerAlgorithms#pairWithTargetSum` | `pairWithTargetSum` |
| 47 | `container-with-most-water` | two-pointers | `algolens_container_with_most_water` | `algolens::two_pointers::container_with_most_water` | `algolens.two_pointers.container_with_most_water` | `org.algolens.twopointers.TwoPointerAlgorithms#containerWithMostWater` | `containerWithMostWater` |
| 48 | `trapping-rain-water` | two-pointers | `algolens_trapping_rain_water` | `algolens::two_pointers::trapping_rain_water` | `algolens.two_pointers.trapping_rain_water` | `org.algolens.twopointers.TwoPointerAlgorithms#trappingRainWater` | `trappingRainWater` |
| 49 | `reverse-array` | two-pointers | `algolens_reverse_array` | `algolens::two_pointers::reverse_array` | `algolens.two_pointers.reverse_array` | `org.algolens.twopointers.TwoPointerAlgorithms#reverseArray` | `reverseArray` |
| 50 | `sorted-squares` | two-pointers | `algolens_sorted_squares` | `algolens::two_pointers::sorted_squares` | `algolens.two_pointers.sorted_squares` | `org.algolens.twopointers.TwoPointerAlgorithms#sortedSquares` | `sortedSquares` |
| 51 | `remove-duplicates-sorted-array` | two-pointers | `algolens_remove_duplicates_sorted_array` | `algolens::two_pointers::remove_duplicates_sorted_array` | `algolens.two_pointers.remove_duplicates_sorted_array` | `org.algolens.twopointers.TwoPointerAlgorithms#removeDuplicatesSortedArray` | `removeDuplicatesSortedArray` |
| 52 | `remove-element` | two-pointers | `algolens_remove_element` | `algolens::two_pointers::remove_element` | `algolens.two_pointers.remove_element` | `org.algolens.twopointers.TwoPointerAlgorithms#removeElement` | `removeElement` |
| 53 | `move-zeroes` | two-pointers | `algolens_move_zeroes` | `algolens::two_pointers::move_zeroes` | `algolens.two_pointers.move_zeroes` | `org.algolens.twopointers.TwoPointerAlgorithms#moveZeroes` | `moveZeroes` |
| 54 | `merge-two-sorted-arrays` | two-pointers | `algolens_merge_two_sorted_arrays` | `algolens::two_pointers::merge_two_sorted_arrays` | `algolens.two_pointers.merge_two_sorted_arrays` | `org.algolens.twopointers.TwoPointerAlgorithms#mergeTwoSortedArrays` | `mergeTwoSortedArrays` |
| 55 | `intersection-sorted-arrays` | two-pointers | `algolens_intersection_sorted_arrays` | `algolens::two_pointers::intersection_sorted_arrays` | `algolens.two_pointers.intersection_sorted_arrays` | `org.algolens.twopointers.TwoPointerAlgorithms#intersectionSortedArrays` | `intersectionSortedArrays` |
| 56 | `three-sum` | two-pointers | `algolens_three_sum` | `algolens::two_pointers::three_sum` | `algolens.two_pointers.three_sum` | `org.algolens.twopointers.TwoPointerAlgorithms#threeSum` | `threeSum` |
| 57 | `four-sum` | two-pointers | `algolens_four_sum` | `algolens::two_pointers::four_sum` | `algolens.two_pointers.four_sum` | `org.algolens.twopointers.TwoPointerAlgorithms#fourSum` | `fourSum` |
| 58 | `dutch-national-flag` | two-pointers | `algolens_dutch_national_flag` | `algolens::two_pointers::dutch_national_flag` | `algolens.two_pointers.dutch_national_flag` | `org.algolens.twopointers.TwoPointerAlgorithms#dutchNationalFlag` | `dutchNationalFlag` |
| 59 | `partition-array` | two-pointers | `algolens_partition_array` | `algolens::two_pointers::partition_array` | `algolens.two_pointers.partition_array` | `org.algolens.twopointers.TwoPointerAlgorithms#partitionArray` | `partitionArray` |

---

## Detailed Algorithm Specifications

### Bubble Sort (`bubble-sort`)

- **Public Entry Points:** C: `algolens_bubble_sort` | C++: `algolens::sorting::bubble_sort` | Python: `algolens.sorting.bubble_sort` | Java: `org.algolens.sorting.SortingAlgorithms#bubbleSort` | JS: `bubbleSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n^2) avg/worst | Auxiliary Space O(1)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Selection Sort (`selection-sort`)

- **Public Entry Points:** C: `algolens_selection_sort` | C++: `algolens::sorting::selection_sort` | Python: `algolens.sorting.selection_sort` | Java: `org.algolens.sorting.SortingAlgorithms#selectionSort` | JS: `selectionSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n^2) | Auxiliary Space O(1)
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Insertion Sort (`insertion-sort`)

- **Public Entry Points:** C: `algolens_insertion_sort` | C++: `algolens::sorting::insertion_sort` | Python: `algolens.sorting.insertion_sort` | Java: `org.algolens.sorting.SortingAlgorithms#insertionSort` | JS: `insertionSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n^2) avg/worst | Auxiliary Space O(1)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Merge Sort (`merge-sort`)

- **Public Entry Points:** C: `algolens_merge_sort` | C++: `algolens::sorting::merge_sort` | Python: `algolens.sorting.merge_sort` | Java: `org.algolens.sorting.SortingAlgorithms#mergeSort` | JS: `mergeSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) | Auxiliary Space O(n)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Quick Sort (Lomuto) (`quick-sort-lomuto`)

- **Public Entry Points:** C: `algolens_quick_sort_lomuto` | C++: `algolens::sorting::quick_sort_lomuto` | Python: `algolens.sorting.quick_sort_lomuto` | Java: `org.algolens.sorting.SortingAlgorithms#quickSortLomuto` | JS: `quickSortLomuto`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) avg, O(n^2) worst | Auxiliary Space O(log n) stack
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Quick Sort (Hoare) (`quick-sort-hoare`)

- **Public Entry Points:** C: `algolens_quick_sort_hoare` | C++: `algolens::sorting::quick_sort_hoare` | Python: `algolens.sorting.quick_sort_hoare` | Java: `org.algolens.sorting.SortingAlgorithms#quickSortHoare` | JS: `quickSortHoare`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) avg, O(n^2) worst | Auxiliary Space O(log n) stack
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Heap Sort (`heap-sort`)

- **Public Entry Points:** C: `algolens_heap_sort` | C++: `algolens::sorting::heap_sort` | Python: `algolens.sorting.heap_sort` | Java: `org.algolens.sorting.SortingAlgorithms#heapSort` | JS: `heapSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) | Auxiliary Space O(1)
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Shell Sort (`shell-sort`)

- **Public Entry Points:** C: `algolens_shell_sort` | C++: `algolens::sorting::shell_sort` | Python: `algolens.sorting.shell_sort` | Java: `org.algolens.sorting.SortingAlgorithms#shellSort` | JS: `shellSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) to O(n^2) | Auxiliary Space O(1)
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Counting Sort (`counting-sort`)

- **Public Entry Points:** C: `algolens_counting_sort` | C++: `algolens::sorting::counting_sort` | Python: `algolens.sorting.counting_sort` | Java: `org.algolens.sorting.SortingAlgorithms#countingSort` | JS: `countingSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Integers with value range (max - min + 1) <= 10000
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n + k) | Auxiliary Space O(n + k)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Radix Sort (`radix-sort`)

- **Public Entry Points:** C: `algolens_radix_sort` | C++: `algolens::sorting::radix_sort` | Python: `algolens.sorting.radix_sort` | Java: `org.algolens.sorting.SortingAlgorithms#radixSort` | JS: `radixSort`
- **Parameters:** `arr` (int[]), `base` (int, default=10)
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Non-negative integers (arr[i] >= 0), base >= 2
- **Preconditions:** All elements must be >= 0.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(d * (n + b)) | Auxiliary Space O(n + b)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Bucket Sort (`bucket-sort`)

- **Public Entry Points:** C: `algolens_bucket_sort` | C++: `algolens::sorting::bucket_sort` | Python: `algolens.sorting.bucket_sort` | Java: `org.algolens.sorting.SortingAlgorithms#bucketSort` | JS: `bucketSort`
- **Parameters:** `arr` (int[]), `bucketCount` (int, default=5)
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Integers, bucketCount >= 1
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n + k) avg, O(n^2) worst | Auxiliary Space O(n + k)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Cocktail Shaker Sort (`cocktail-shaker-sort`)

- **Public Entry Points:** C: `algolens_cocktail_shaker_sort` | C++: `algolens::sorting::cocktail_shaker_sort` | Python: `algolens.sorting.cocktail_shaker_sort` | Java: `org.algolens.sorting.SortingAlgorithms#cocktailShakerSort` | JS: `cocktailShakerSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n^2) avg/worst | Auxiliary Space O(1)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Comb Sort (`comb-sort`)

- **Public Entry Points:** C: `algolens_comb_sort` | C++: `algolens::sorting::comb_sort` | Python: `algolens.sorting.comb_sort` | Java: `org.algolens.sorting.SortingAlgorithms#combSort` | JS: `combSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) avg, O(n^2) worst | Auxiliary Space O(1)
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Gnome Sort (`gnome-sort`)

- **Public Entry Points:** C: `algolens_gnome_sort` | C++: `algolens::sorting::gnome_sort` | Python: `algolens.sorting.gnome_sort` | Java: `org.algolens.sorting.SortingAlgorithms#gnomeSort` | JS: `gnomeSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n^2) avg/worst | Auxiliary Space O(1)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Cycle Sort (`cycle-sort`)

- **Public Entry Points:** C: `algolens_cycle_sort` | C++: `algolens::sorting::cycle_sort` | Python: `algolens.sorting.cycle_sort` | Java: `org.algolens.sorting.SortingAlgorithms#cycleSort` | JS: `cycleSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n^2) | Auxiliary Space O(1)
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Pigeonhole Sort (`pigeonhole-sort`)

- **Public Entry Points:** C: `algolens_pigeonhole_sort` | C++: `algolens::sorting::pigeonhole_sort` | Python: `algolens.sorting.pigeonhole_sort` | Java: `org.algolens.sorting.SortingAlgorithms#pigeonholeSort` | JS: `pigeonholeSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Integers with value range (max - min + 1) <= 10000
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n + k) | Auxiliary Space O(n + k)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### TimSort (Educational) (`tim-sort`)

- **Public Entry Points:** C: `algolens_tim_sort` | C++: `algolens::sorting::tim_sort` | Python: `algolens.sorting.tim_sort` | Java: `org.algolens.sorting.SortingAlgorithms#timSort` | JS: `timSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n log n) avg/worst | Auxiliary Space O(n)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### IntroSort (`intro-sort`)

- **Public Entry Points:** C: `algolens_intro_sort` | C++: `algolens::sorting::intro_sort` | Python: `algolens.sorting.intro_sort` | Java: `org.algolens.sorting.SortingAlgorithms#introSort` | JS: `introSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) | Auxiliary Space O(log n) stack
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Three-Way Quick Sort (`three-way-quick-sort`)

- **Public Entry Points:** C: `algolens_three_way_quick_sort` | C++: `algolens::sorting::three_way_quick_sort` | Python: `algolens.sorting.three_way_quick_sort` | Java: `org.algolens.sorting.SortingAlgorithms#threeWayQuickSort` | JS: `threeWayQuickSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n log n) avg, O(n^2) worst | Auxiliary Space O(log n) stack
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Randomized Quick Sort (`randomized-quick-sort`)

- **Public Entry Points:** C: `algolens_randomized_quick_sort` | C++: `algolens::sorting::randomized_quick_sort` | Python: `algolens.sorting.randomized_quick_sort` | Java: `org.algolens.sorting.SortingAlgorithms#randomizedQuickSort` | JS: `randomizedQuickSort`
- **Parameters:** `arr` (int[]), `seed` (uint32/Random)
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) expected, O(n^2) worst | Auxiliary Space O(log n) stack
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Bitonic Sort (`bitonic-sort`)

- **Public Entry Points:** C: `algolens_bitonic_sort` | C++: `algolens::sorting::bitonic_sort` | Python: `algolens.sorting.bitonic_sort` | Java: `org.algolens.sorting.SortingAlgorithms#bitonicSort` | JS: `bitonicSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Power-of-two length (n == 0 or (n & (n - 1)) == 0)
- **Preconditions:** Array length must be 0 or a power of 2.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log^2 n) | Auxiliary Space O(log^2 n) stack
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Odd-Even Sort (`odd-even-sort`)

- **Public Entry Points:** C: `algolens_odd_even_sort` | C++: `algolens::sorting::odd_even_sort` | Python: `algolens.sorting.odd_even_sort` | Java: `org.algolens.sorting.SortingAlgorithms#oddEvenSort` | JS: `oddEvenSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n^2) avg/worst | Auxiliary Space O(1)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Pancake Sort (`pancake-sort`)

- **Public Entry Points:** C: `algolens_pancake_sort` | C++: `algolens::sorting::pancake_sort` | Python: `algolens.sorting.pancake_sort` | Java: `org.algolens.sorting.SortingAlgorithms#pancakeSort` | JS: `pancakeSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n^2) | Auxiliary Space O(1)
- **Stability:** Unstable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Strand Sort (`strand-sort`)

- **Public Entry Points:** C: `algolens_strand_sort` | C++: `algolens::sorting::strand_sort` | Python: `algolens.sorting.strand_sort` | Java: `org.algolens.sorting.SortingAlgorithms#strandSort` | JS: `strandSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n) best, O(n^2) avg/worst | Auxiliary Space O(n)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Tree Sort (`tree-sort`)

- **Public Entry Points:** C: `algolens_tree_sort` | C++: `algolens::sorting::tree_sort` | Python: `algolens.sorting.tree_sort` | Java: `org.algolens.sorting.SortingAlgorithms#treeSort` | JS: `treeSort`
- **Parameters:** `arr` (int[])
- **Output Contract:** Sorts array in non-decreasing order; preserves multiset of elements.
- **Mutation Behavior:** In-place mutation of input array/vector/list.
- **Supported Input Domain:** Arbitrary 32-bit signed integers (int32).
- **Preconditions:** Non-null array/container.
- **Error Behavior:** Returns error status (C) or throws exception (C++/Python/Java/JS) on null pointers or invalid domain inputs.
- **Complexity:** Time O(n log n) avg, O(n^2) worst | Auxiliary Space O(n)
- **Stability:** Stable
- **Numeric Limits:** 32-bit signed int in C/C++/Java; IEEE-754 safe integer / arbitrary int in JS/Python; max array length <= INT_MAX in C/Java.
- **Memory Ownership:** Caller retains ownership of input array; temporary internal buffers (if any) are freed before return.
- **Browser vs. Native Limits:** Browser engine caps sorting inputs at n <= 50 and 5000 frames; native libraries allow arbitrary sizes within memory/range limits.

### Linear Search (`linear-search`)

- **Public Entry Points:** C: `algolens_linear_search` | C++: `algolens::searching::linear_search` | Python: `algolens.searching.linear_search` | Java: `org.algolens.searching.SearchingAlgorithms#linearSearch` | JS: `linearSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** None (works on unsorted arrays).
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Sentinel Linear Search (`sentinel-linear-search`)

- **Public Entry Points:** C: `algolens_sentinel_linear_search` | C++: `algolens::searching::sentinel_linear_search` | Python: `algolens.searching.sentinel_linear_search` | Java: `org.algolens.searching.SearchingAlgorithms#sentinelLinearSearch` | JS: `sentinelLinearSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** None (works on unsorted arrays).
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(n) | Auxiliary Space O(1) canonical / O(n) const-safe wrapper
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Iterative Binary Search (`binary-search-iterative`)

- **Public Entry Points:** C: `algolens_binary_search_iterative` | C++: `algolens::searching::binary_search_iterative` | Python: `algolens.searching.binary_search_iterative` | Java: `org.algolens.searching.SearchingAlgorithms#binarySearchIterative` | JS: `binarySearchIterative`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Recursive Binary Search (`binary-search-recursive`)

- **Public Entry Points:** C: `algolens_binary_search_recursive` | C++: `algolens::searching::binary_search_recursive` | Python: `algolens.searching.binary_search_recursive` | Java: `org.algolens.searching.SearchingAlgorithms#binarySearchRecursive` | JS: `binarySearchRecursive`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(log n) stack
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Jump Search (`jump-search`)

- **Public Entry Points:** C: `algolens_jump_search` | C++: `algolens::searching::jump_search` | Python: `algolens.searching.jump_search` | Java: `org.algolens.searching.SearchingAlgorithms#jumpSearch` | JS: `jumpSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(sqrt(n)) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Interpolation Search (`interpolation-search`)

- **Public Entry Points:** C: `algolens_interpolation_search` | C++: `algolens::searching::interpolation_search` | Python: `algolens.searching.interpolation_search` | Java: `org.algolens.searching.SearchingAlgorithms#interpolationSearch` | JS: `interpolationSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log log n) uniform avg, O(n) worst | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Exponential Search (`exponential-search`)

- **Public Entry Points:** C: `algolens_exponential_search` | C++: `algolens::searching::exponential_search` | Python: `algolens.searching.exponential_search` | Java: `org.algolens.searching.SearchingAlgorithms#exponentialSearch` | JS: `exponentialSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log i) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Fibonacci Search (`fibonacci-search`)

- **Public Entry Points:** C: `algolens_fibonacci_search` | C++: `algolens::searching::fibonacci_search` | Python: `algolens.searching.fibonacci_search` | Java: `org.algolens.searching.SearchingAlgorithms#fibonacciSearch` | JS: `fibonacciSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Ternary Search (`ternary-search`)

- **Public Entry Points:** C: `algolens_ternary_search` | C++: `algolens::searching::ternary_search` | Python: `algolens.searching.ternary_search` | Java: `org.algolens.searching.SearchingAlgorithms#ternarySearch` | JS: `ternarySearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log_3 n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Uniform Binary Search (`uniform-binary-search`)

- **Public Entry Points:** C: `algolens_uniform_binary_search` | C++: `algolens::searching::uniform_binary_search` | Python: `algolens.searching.uniform_binary_search` | Java: `org.algolens.searching.SearchingAlgorithms#uniformBinarySearch` | JS: `uniformBinarySearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(log n)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Meta Binary Search (`meta-binary-search`)

- **Public Entry Points:** C: `algolens_meta_binary_search` | C++: `algolens::searching::meta_binary_search` | Python: `algolens.searching.meta_binary_search` | Java: `org.algolens.searching.SearchingAlgorithms#metaBinarySearch` | JS: `metaBinarySearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Galloping Search (`galloping-search`)

- **Public Entry Points:** C: `algolens_galloping_search` | C++: `algolens::searching::galloping_search` | Python: `algolens.searching.galloping_search` | Java: `org.algolens.searching.SearchingAlgorithms#gallopingSearch` | JS: `gallopingSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log i) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Indexed Sequential Search (`block-search`)

- **Public Entry Points:** C: `algolens_block_search` | C++: `algolens::searching::block_search` | Python: `algolens.searching.block_search` | Java: `org.algolens.searching.SearchingAlgorithms#blockSearch` | JS: `blockSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(n/b + b) | Auxiliary Space O(n/b)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### First Occurrence Search (`first-occurrence-search`)

- **Public Entry Points:** C: `algolens_first_occurrence_search` | C++: `algolens::searching::first_occurrence_search` | Python: `algolens.searching.first_occurrence_search` | Java: `org.algolens.searching.SearchingAlgorithms#firstOccurrenceSearch` | JS: `firstOccurrenceSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** Smallest index i where arr[i] == target, or -1.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Last Occurrence Search (`last-occurrence-search`)

- **Public Entry Points:** C: `algolens_last_occurrence_search` | C++: `algolens::searching::last_occurrence_search` | Python: `algolens.searching.last_occurrence_search` | Java: `org.algolens.searching.SearchingAlgorithms#lastOccurrenceSearch` | JS: `lastOccurrenceSearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** Largest index i where arr[i] == target, or -1.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Lower Bound (`lower-bound`)

- **Public Entry Points:** C: `algolens_lower_bound` | C++: `algolens::searching::lower_bound` | Python: `algolens.searching.lower_bound` | Java: `org.algolens.searching.SearchingAlgorithms#lowerBound` | JS: `lowerBound`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** First insertion index in [0..n] preserving sorted order.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Upper Bound (`upper-bound`)

- **Public Entry Points:** C: `algolens_upper_bound` | C++: `algolens::searching::upper_bound` | Python: `algolens.searching.upper_bound` | Java: `org.algolens.searching.SearchingAlgorithms#upperBound` | JS: `upperBound`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** First insertion index in [0..n] preserving sorted order.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Input array must be sorted in non-decreasing order.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Rotated Sorted Array Search (`rotated-array-search`)

- **Public Entry Points:** C: `algolens_rotated_array_search` | C++: `algolens::searching::rotated_array_search` | Python: `algolens.searching.rotated_array_search` | Java: `org.algolens.searching.SearchingAlgorithms#rotatedArraySearch` | JS: `rotatedArraySearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Precondition: rotated.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) avg, O(n) with duplicates | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Nearly Sorted Array Search (`nearly-sorted-array-search`)

- **Public Entry Points:** C: `algolens_nearly_sorted_array_search` | C++: `algolens::searching::nearly_sorted_array_search` | Python: `algolens.searching.nearly_sorted_array_search` | Java: `org.algolens.searching.SearchingAlgorithms#nearlySortedArraySearch` | JS: `nearlySortedArraySearch`
- **Parameters:** `arr` (const int[]), `target` (int)
- **Output Contract:** 0-based matching index i where arr[i] == target, or -1 if absent.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Precondition: nearly-sorted (±1).
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(log n) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Sorted 2D Matrix Search (`sorted-matrix-search`)

- **Public Entry Points:** C: `algolens_sorted_matrix_search` | C++: `algolens::searching::sorted_matrix_search` | Python: `algolens.searching.sorted_matrix_search` | Java: `org.algolens.searching.SearchingAlgorithms#sortedMatrixSearch` | JS: `sortedMatrixSearch`
- **Parameters:** `matrix` (int[][] (row-major flat + rows/cols in C)), `target` (int)
- **Output Contract:** 0-based (row, col) coordinate if found, or (-1, -1) / found=0 if not found.
- **Mutation Behavior:** Non-mutating across all 5 library APIs (sentinel-linear-search copies/isolates in const-safe wrappers).
- **Supported Input Domain:** 32-bit signed integers.
- **Preconditions:** Precondition: row-and-col-sorted.
- **Error Behavior:** Empty arrays return documented not-found (-1, or 0 for lower/upper bound). Null pointers or ragged matrices return error / throw exception.
- **Complexity:** Time O(rows + cols) | Auxiliary Space O(1)
- **Stability:** N/A (read-only search)
- **Numeric Limits:** 32-bit signed int; midpoint uses low + (high - low) / 2 to avoid signed overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps searching presets for visualization; native libraries search arbitrary sizes.

### Pair with Target Sum (`pair-with-target-sum`)

- **Public Entry Points:** C: `algolens_pair_with_target_sum` | C++: `algolens::two_pointers::pair_with_target_sum` | Python: `algolens.two_pointers.pair_with_target_sum` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#pairWithTargetSum` | JS: `pairWithTargetSum`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Pair of 0-based indices (i, j) or not-found (-1, -1)
- **Mutation Behavior:** non-mutating
- **Supported Input Domain:** Non-decreasing sorted 32-bit int array, 64-bit target sum
- **Preconditions:** Non-decreasing sorted 32-bit int array, 64-bit target sum
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Container With Most Water (`container-with-most-water`)

- **Public Entry Points:** C: `algolens_container_with_most_water` | C++: `algolens::two_pointers::container_with_most_water` | Python: `algolens.two_pointers.container_with_most_water` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#containerWithMostWater` | JS: `containerWithMostWater`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** 64-bit maximum area (long long / int64 / BigInt-free safe integer)
- **Mutation Behavior:** non-mutating
- **Supported Input Domain:** Non-negative heights (height[i] >= 0)
- **Preconditions:** Non-negative heights (height[i] >= 0)
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Trapping Rain Water (`trapping-rain-water`)

- **Public Entry Points:** C: `algolens_trapping_rain_water` | C++: `algolens::two_pointers::trapping_rain_water` | Python: `algolens.two_pointers.trapping_rain_water` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#trappingRainWater` | JS: `trappingRainWater`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** 64-bit total trapped water
- **Mutation Behavior:** non-mutating
- **Supported Input Domain:** Non-negative elevations (height[i] >= 0)
- **Preconditions:** Non-negative elevations (height[i] >= 0)
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Reverse Array (`reverse-array`)

- **Public Entry Points:** C: `algolens_reverse_array` | C++: `algolens::two_pointers::reverse_array` | Python: `algolens.two_pointers.reverse_array` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#reverseArray` | JS: `reverseArray`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Reversed array in-place
- **Mutation Behavior:** in-place
- **Supported Input Domain:** Arbitrary 32-bit integers
- **Preconditions:** Arbitrary 32-bit integers
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Squares of a Sorted Array (`sorted-squares`)

- **Public Entry Points:** C: `algolens_sorted_squares` | C++: `algolens::two_pointers::sorted_squares` | Python: `algolens.two_pointers.sorted_squares` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#sortedSquares` | JS: `sortedSquares`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Non-decreasing array of squared values
- **Mutation Behavior:** non-mutating (returns new 64-bit array)
- **Supported Input Domain:** Non-decreasing sorted integers in [-10000000, 10000000] for cross-language exactness
- **Preconditions:** Non-decreasing sorted integers in [-10000000, 10000000] for cross-language exactness
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(n)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** C library allocates output struct freed via algolens_*_free(); C++/Python/Java/JS return managed containers.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Remove Duplicates from Sorted Array (`remove-duplicates-sorted-array`)

- **Public Entry Points:** C: `algolens_remove_duplicates_sorted_array` | C++: `algolens::two_pointers::remove_duplicates_sorted_array` | Python: `algolens.two_pointers.remove_duplicates_sorted_array` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#removeDuplicatesSortedArray` | JS: `removeDuplicatesSortedArray`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Logical compacted length k with unique elements in prefix [0..k-1]
- **Mutation Behavior:** in-place compaction
- **Supported Input Domain:** Non-decreasing sorted integers
- **Preconditions:** Non-decreasing sorted integers
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** Order-preserving
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Remove Element (`remove-element`)

- **Public Entry Points:** C: `algolens_remove_element` | C++: `algolens::two_pointers::remove_element` | Python: `algolens.two_pointers.remove_element` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#removeElement` | JS: `removeElement`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Logical compacted length k with elements != targetVal in prefix [0..k-1]
- **Mutation Behavior:** in-place compaction
- **Supported Input Domain:** Arbitrary 32-bit integers
- **Preconditions:** Arbitrary 32-bit integers
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** Order-preserving
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Move Zeroes (`move-zeroes`)

- **Public Entry Points:** C: `algolens_move_zeroes` | C++: `algolens::two_pointers::move_zeroes` | Python: `algolens.two_pointers.move_zeroes` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#moveZeroes` | JS: `moveZeroes`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Array reordered in-place with relative non-zero order preserved and zeroes at tail
- **Mutation Behavior:** in-place compaction
- **Supported Input Domain:** Arbitrary 32-bit integers
- **Preconditions:** Arbitrary 32-bit integers
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** Order-preserving
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Merge Two Sorted Arrays (`merge-two-sorted-arrays`)

- **Public Entry Points:** C: `algolens_merge_two_sorted_arrays` | C++: `algolens::two_pointers::merge_two_sorted_arrays` | Python: `algolens.two_pointers.merge_two_sorted_arrays` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#mergeTwoSortedArrays` | JS: `mergeTwoSortedArrays`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Merged non-decreasing array of length nA + nB
- **Mutation Behavior:** non-mutating (returns merged array)
- **Supported Input Domain:** Two non-decreasing sorted arrays
- **Preconditions:** Two non-decreasing sorted arrays
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(nA + nB) | Auxiliary Space O(nA + nB)
- **Stability:** Order-preserving
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** C library allocates output struct freed via algolens_*_free(); C++/Python/Java/JS return managed containers.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Intersection of Sorted Arrays (`intersection-sorted-arrays`)

- **Public Entry Points:** C: `algolens_intersection_sorted_arrays` | C++: `algolens::two_pointers::intersection_sorted_arrays` | Python: `algolens.two_pointers.intersection_sorted_arrays` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#intersectionSortedArrays` | JS: `intersectionSortedArrays`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Sorted multiset intersection array
- **Mutation Behavior:** non-mutating (returns intersection array)
- **Supported Input Domain:** Two non-decreasing sorted arrays
- **Preconditions:** Two non-decreasing sorted arrays
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(nA + nB) | Auxiliary Space O(min(nA, nB))
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** C library allocates output struct freed via algolens_*_free(); C++/Python/Java/JS return managed containers.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Three Sum (`three-sum`)

- **Public Entry Points:** C: `algolens_three_sum` | C++: `algolens::two_pointers::three_sum` | Python: `algolens.two_pointers.three_sum` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#threeSum` | JS: `threeSum`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Unique sorted triplets [a, b, c] summing to target
- **Mutation Behavior:** non-mutating (sorts internal copy)
- **Supported Input Domain:** Arbitrary 32-bit integers, 64-bit target sum
- **Preconditions:** Arbitrary 32-bit integers, 64-bit target sum
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n^2) | Auxiliary Space O(n) + output
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** C library allocates output struct freed via algolens_*_free(); C++/Python/Java/JS return managed containers.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Four Sum (`four-sum`)

- **Public Entry Points:** C: `algolens_four_sum` | C++: `algolens::two_pointers::four_sum` | Python: `algolens.two_pointers.four_sum` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#fourSum` | JS: `fourSum`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Unique sorted quadruplets [a, b, c, d] summing to target
- **Mutation Behavior:** non-mutating (sorts internal copy)
- **Supported Input Domain:** Arbitrary 32-bit integers, 64-bit target sum
- **Preconditions:** Arbitrary 32-bit integers, 64-bit target sum
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n^3) | Auxiliary Space O(n) + output
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** C library allocates output struct freed via algolens_*_free(); C++/Python/Java/JS return managed containers.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Dutch National Flag (`dutch-national-flag`)

- **Public Entry Points:** C: `algolens_dutch_national_flag` | C++: `algolens::two_pointers::dutch_national_flag` | Python: `algolens.two_pointers.dutch_national_flag` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#dutchNationalFlag` | JS: `dutchNationalFlag`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Array partitioned into 0s, 1s, then 2s
- **Mutation Behavior:** in-place partitioning
- **Supported Input Domain:** Elements strictly in {0, 1, 2}
- **Preconditions:** Elements strictly in {0, 1, 2}
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

### Partition Array (`partition-array`)

- **Public Entry Points:** C: `algolens_partition_array` | C++: `algolens::two_pointers::partition_array` | Python: `algolens.two_pointers.partition_array` | Java: `org.algolens.twopointers.TwoPointerAlgorithms#partitionArray` | JS: `partitionArray`
- **Parameters:** `inputs` (See language signature)
- **Output Contract:** Boundary index b such that [0..b-1] < pivot and [b..n-1] >= pivot
- **Mutation Behavior:** in-place partitioning
- **Supported Input Domain:** Arbitrary 32-bit integers
- **Preconditions:** Arbitrary 32-bit integers
- **Error Behavior:** Null pointers, negative heights (container/rain water), invalid {0,1,2} values (DNF), or allocation failures return error status or raise exceptions.
- **Complexity:** Time O(n) | Auxiliary Space O(1)
- **Stability:** N/A
- **Numeric Limits:** 64-bit accumulators (long long / long / Python int / JS safe integer) prevent 32-bit sum/product overflow.
- **Memory Ownership:** No heap ownership transferred to caller.
- **Browser vs. Native Limits:** Browser caps array lengths and frame counts (5000); native libraries scale to memory limits.

## Phase 02.3 sliding windows

All ranges are half-open. See [contracts and memory ownership](SLIDING_WINDOW_ARCHITECTURE.md).

| Algorithm | C | C++ | Python | Java | JavaScript | Result |
|---|---|---|---|---|---|---|
| Maximum Sum Subarray of Size K | `algolens_maximum_sum_subarray_k` | `algolens::sliding_window::maximum_sum_subarray_k` | `algolens.sliding_window.maximum_sum_subarray_k` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#maximumSumSubarrayK` | `maximumSumSubarrayK` | Largest sum and earliest bounds |
| Maximum Average Subarray | `algolens_maximum_average_subarray` | `algolens::sliding_window::maximum_average_subarray` | `algolens.sliding_window.maximum_average_subarray` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#maximumAverageSubarray` | `maximumAverageSubarray` | Largest average and earliest bounds |
| First Negative Integer in Every Window | `algolens_first_negative_in_window` | `algolens::sliding_window::first_negative_in_window` | `algolens.sliding_window.first_negative_in_window` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#firstNegativeInWindow` | `firstNegativeInWindow` | First negative per window, with an absent marker |
| Count Distinct Elements in Every Window | `algolens_count_distinct_in_window` | `algolens::sliding_window::count_distinct_in_window` | `algolens.sliding_window.count_distinct_in_window` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#countDistinctInWindow` | `countDistinctInWindow` | Distinct count per window |
| Sliding Window Maximum | `algolens_sliding_window_maximum` | `algolens::sliding_window::sliding_window_maximum` | `algolens.sliding_window.sliding_window_maximum` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#slidingWindowMaximum` | `slidingWindowMaximum` | Maximum per window |
| Sliding Window Minimum | `algolens_sliding_window_minimum` | `algolens::sliding_window::sliding_window_minimum` | `algolens.sliding_window.sliding_window_minimum` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#slidingWindowMinimum` | `slidingWindowMinimum` | Minimum per window |
| Minimum Size Subarray Sum | `algolens_minimum_size_subarray_sum` | `algolens::sliding_window::minimum_size_subarray_sum` | `algolens.sliding_window.minimum_size_subarray_sum` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#minimumSizeSubarraySum` | `minimumSizeSubarraySum` | Shortest qualifying bounds |
| Maximum Consecutive Ones III | `algolens_maximum_consecutive_ones_iii` | `algolens::sliding_window::maximum_consecutive_ones_iii` | `algolens.sliding_window.maximum_consecutive_ones_iii` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#maximumConsecutiveOnesIii` | `maximumConsecutiveOnesIii` | Longest bounds within the zero budget |
| Fruit Into Baskets | `algolens_fruit_into_baskets` | `algolens::sliding_window::fruit_into_baskets` | `algolens.sliding_window.fruit_into_baskets` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#fruitIntoBaskets` | `fruitIntoBaskets` | Longest bounds with at most two values |
| Longest Substring Without Repeating Characters | `algolens_longest_substring_without_repeating` | `algolens::sliding_window::longest_substring_without_repeating` | `algolens.sliding_window.longest_substring_without_repeating` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#longestSubstringWithoutRepeating` | `longestSubstringWithoutRepeating` | Longest unique substring |
| Longest Substring with K Distinct Characters | `algolens_longest_substring_k_distinct` | `algolens::sliding_window::longest_substring_k_distinct` | `algolens.sliding_window.longest_substring_k_distinct` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#longestSubstringKDistinct` | `longestSubstringKDistinct` | Longest substring with exactly k characters |
| Minimum Window Substring | `algolens_minimum_window_substring` | `algolens::sliding_window::minimum_window_substring` | `algolens.sliding_window.minimum_window_substring` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#minimumWindowSubstring` | `minimumWindowSubstring` | Shortest substring covering all target copies |
| Longest Repeating Character Replacement | `algolens_longest_repeating_character_replacement` | `algolens::sliding_window::longest_repeating_character_replacement` | `algolens.sliding_window.longest_repeating_character_replacement` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#longestRepeatingCharacterReplacement` | `longestRepeatingCharacterReplacement` | Longest achievable replacement window |
| Permutation in String | `algolens_permutation_in_string` | `algolens::sliding_window::permutation_in_string` | `algolens.sliding_window.permutation_in_string` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#permutationInString` | `permutationInString` | Whether a match exists and its earliest location |
| Find All Anagrams in a String | `algolens_find_all_anagrams` | `algolens::sliding_window::find_all_anagrams` | `algolens.sliding_window.find_all_anagrams` | `org.algolens.slidingwindow.SlidingWindowAlgorithms#findAllAnagrams` | `findAllAnagrams` | Ascending starts of all matches |

## Phase 02.4 string algorithms

All string algorithms validate printable ASCII (`0x20..0x7E`), use 0-based indices and half-open `[start, end)` bounds, and require C callers to free heap-allocated outputs (`algolens_int_array_free`, `algolens_string_result_free`, `algolens_periodicity_result_free`, `algolens_rle_result_free`). See [String algorithms architecture](STRING_ALGORITHMS_ARCHITECTURE.md).

| Algorithm | C | C++ | Python | Java | JavaScript | Result |
|---|---|---|---|---|---|---|
| Naive Pattern Matching | `algolens_naive_pattern_matching` | `algolens::strings::naive_pattern_matching` | `algolens.strings.naive_pattern_matching` | `org.algolens.strings.StringAlgorithms#naivePatternMatching` | `naivePatternMatching` | Ascending match start indices |
| Knuth–Morris–Pratt | `algolens_knuth_morris_pratt` | `algolens::strings::knuth_morris_pratt` | `algolens.strings.knuth_morris_pratt` | `org.algolens.strings.StringAlgorithms#knuthMorrisPratt` | `knuthMorrisPratt` | Ascending match start indices |
| Rabin–Karp | `algolens_rabin_karp` | `algolens::strings::rabin_karp` | `algolens.strings.rabin_karp` | `org.algolens.strings.StringAlgorithms#rabinKarp` | `rabinKarp` | Ascending verified match indices |
| Z Algorithm | `algolens_z_algorithm` | `algolens::strings::z_algorithm` | `algolens.strings.z_algorithm` | `org.algolens.strings.StringAlgorithms#zAlgorithm` | `zAlgorithm` | Ascending match start indices |
| Boyer–Moore | `algolens_boyer_moore` | `algolens::strings::boyer_moore` | `algolens.strings.boyer_moore` | `org.algolens.strings.StringAlgorithms#boyerMoore` | `boyerMoore` | Ascending match start indices |
| Horspool | `algolens_horspool` | `algolens::strings::horspool` | `algolens.strings.horspool` | `org.algolens.strings.StringAlgorithms#horspool` | `horspool` | Ascending match start indices |
| Finite Automaton Pattern Matching | `algolens_finite_automaton_pattern_matching` | `algolens::strings::finite_automaton_pattern_matching` | `algolens.strings.finite_automaton_pattern_matching` | `org.algolens.strings.StringAlgorithms#finiteAutomatonPatternMatching` | `finiteAutomatonPatternMatching` | Ascending match start indices |
| Manacher's Algorithm | `algolens_manachers_algorithm` | `algolens::strings::manachers_algorithm` | `algolens.strings.manachers_algorithm` | `org.algolens.strings.StringAlgorithms#manachersAlgorithm` | `manachersAlgorithm` | Earliest-start longest palindrome |
| Longest Common Prefix | `algolens_longest_common_prefix` | `algolens::strings::longest_common_prefix` | `algolens.strings.longest_common_prefix` | `org.algolens.strings.StringAlgorithms#longestCommonPrefix` | `longestCommonPrefix` | Shared prefix string |
| Longest Palindromic Substring | `algolens_longest_palindromic_substring` | `algolens::strings::longest_palindromic_substring` | `algolens.strings.longest_palindromic_substring` | `org.algolens.strings.StringAlgorithms#longestPalindromicSubstring` | `longestPalindromicSubstring` | Earliest-start longest palindrome |
| String Rotation | `algolens_string_rotation` | `algolens::strings::string_rotation` | `algolens.strings.string_rotation` | `org.algolens.strings.StringAlgorithms#stringRotation` | `stringRotation` | Boolean rotation equivalence |
| String Periodicity | `algolens_string_periodicity` | `algolens::strings::string_periodicity` | `algolens.strings.string_periodicity` | `org.algolens.strings.StringAlgorithms#stringPeriodicity` | `stringPeriodicity` | Minimal unit, period, repetitions |
| Run-Length Encoding | `algolens_run_length_encoding` | `algolens::strings::run_length_encoding` | `algolens.strings.run_length_encoding` | `org.algolens.strings.StringAlgorithms#runLengthEncoding` | `runLengthEncoding` | Sequence of `(char, count)` runs |
| String Anagram Checking | `algolens_string_anagram_checking` | `algolens::strings::string_anagram_checking` | `algolens.strings.string_anagram_checking` | `org.algolens.strings.StringAlgorithms#stringAnagramChecking` | `stringAnagramChecking` | Case-sensitive anagram boolean |
| Isomorphic Strings | `algolens_isomorphic_strings` | `algolens::strings::isomorphic_strings` | `algolens.strings.isomorphic_strings` | `org.algolens.strings.StringAlgorithms#isomorphicStrings` | `isomorphicStrings` | Bijective mapping boolean |
