from .._loader import load_native_module


def naive_pattern_matching(text, pattern):
    return load_native_module("naive_pattern_matching").naive_pattern_matching(text, pattern)


def knuth_morris_pratt(text, pattern):
    return load_native_module("knuth_morris_pratt").knuth_morris_pratt(text, pattern)


def rabin_karp(text, pattern):
    return load_native_module("rabin_karp").rabin_karp(text, pattern)


def z_algorithm(text, pattern):
    return load_native_module("z_algorithm").z_algorithm(text, pattern)


def boyer_moore(text, pattern):
    return load_native_module("boyer_moore").boyer_moore(text, pattern)


def horspool(text, pattern):
    return load_native_module("horspool").horspool(text, pattern)


def finite_automaton_pattern_matching(text, pattern):
    return load_native_module("finite_automaton_pattern_matching").finite_automaton_pattern_matching(text, pattern)


def manachers_algorithm(text):
    return load_native_module("manachers_algorithm").manachers_algorithm(text)


def longest_common_prefix(strings):
    return load_native_module("longest_common_prefix").longest_common_prefix(strings)


def longest_palindromic_substring(text):
    return load_native_module("longest_palindromic_substring").longest_palindromic_substring(text)


def string_rotation(first, second):
    return load_native_module("string_rotation").string_rotation(first, second)


def string_periodicity(text):
    return load_native_module("string_periodicity").string_periodicity(text)


def run_length_encoding(text):
    return load_native_module("run_length_encoding").run_length_encoding(text)


def string_anagram_checking(first, second):
    return load_native_module("string_anagram_checking").string_anagram_checking(first, second)


def isomorphic_strings(first, second):
    return load_native_module("isomorphic_strings").isomorphic_strings(first, second)
