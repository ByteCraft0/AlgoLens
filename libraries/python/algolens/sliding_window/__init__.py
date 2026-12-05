from .._loader import load_native_module


def maximum_sum_subarray_k(values, k):
    return load_native_module("maximum_sum_subarray_k").maximum_sum_subarray_k(values, k)


def maximum_average_subarray(values, k):
    return load_native_module("maximum_average_subarray").maximum_average_subarray(values, k)


def first_negative_in_window(values, k):
    return load_native_module("first_negative_in_window").first_negative_in_window(values, k)


def count_distinct_in_window(values, k):
    return load_native_module("count_distinct_in_window").count_distinct_in_window(values, k)


def sliding_window_maximum(values, k):
    return load_native_module("sliding_window_maximum").sliding_window_maximum(values, k)


def sliding_window_minimum(values, k):
    return load_native_module("sliding_window_minimum").sliding_window_minimum(values, k)


def minimum_size_subarray_sum(values, target):
    return load_native_module("minimum_size_subarray_sum").minimum_size_subarray_sum(values, target)


def maximum_consecutive_ones_iii(values, k):
    return load_native_module("maximum_consecutive_ones_iii").maximum_consecutive_ones_iii(values, k)


def fruit_into_baskets(values):
    return load_native_module("fruit_into_baskets").fruit_into_baskets(values)


def longest_substring_without_repeating(source):
    return load_native_module("longest_substring_without_repeating").longest_substring_without_repeating(source)


def longest_substring_k_distinct(source, k):
    return load_native_module("longest_substring_k_distinct").longest_substring_k_distinct(source, k)


def minimum_window_substring(source, pattern):
    return load_native_module("minimum_window_substring").minimum_window_substring(source, pattern)


def longest_repeating_character_replacement(source, k):
    return load_native_module("longest_repeating_character_replacement").longest_repeating_character_replacement(source, k)


def permutation_in_string(source, pattern):
    return load_native_module("permutation_in_string").permutation_in_string(source, pattern)


def find_all_anagrams(source, pattern):
    return load_native_module("find_all_anagrams").find_all_anagrams(source, pattern)
