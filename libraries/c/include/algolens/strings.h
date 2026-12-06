#ifndef ALGOLENS_STRINGS_H
#define ALGOLENS_STRINGS_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef struct algolens_string_result {
    char *data;
    size_t len;
} algolens_string_result_t;

typedef struct algolens_palindrome_result {
    int found;
    size_t start;
    size_t end;
    size_t length;
} algolens_palindrome_result_t;

typedef struct algolens_periodicity_result {
    int is_periodic;
    size_t period;
    size_t repetitions;
    char *unit;
    size_t unit_len;
} algolens_periodicity_result_t;

typedef struct algolens_rle_run {
    char ch;
    size_t count;
} algolens_rle_run_t;

typedef struct algolens_rle_result {
    algolens_rle_run_t *runs;
    size_t count;
} algolens_rle_result_t;

void algolens_string_result_free(algolens_string_result_t *res);
void algolens_periodicity_result_free(algolens_periodicity_result_t *res);
void algolens_rle_result_free(algolens_rle_result_t *res);

/* Group A: Pattern Searching (returns 0-based start positions in ascending order) */
algolens_status_t algolens_naive_pattern_matching(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);
algolens_status_t algolens_knuth_morris_pratt(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);
algolens_status_t algolens_rabin_karp(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);
algolens_status_t algolens_z_algorithm(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);
algolens_status_t algolens_boyer_moore(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);
algolens_status_t algolens_horspool(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);
algolens_status_t algolens_finite_automaton_pattern_matching(const char *text, size_t text_len, const char *pattern, size_t pattern_len, algolens_int_array_t *out);

/* Group B: Palindromes and Prefixes */
algolens_status_t algolens_manachers_algorithm(const char *text, size_t text_len, algolens_palindrome_result_t *out);
algolens_status_t algolens_longest_common_prefix(const char *const *strings, size_t count, algolens_string_result_t *out);
algolens_status_t algolens_longest_palindromic_substring(const char *text, size_t text_len, algolens_palindrome_result_t *out);

/* Group C: String Properties and Transformations */
algolens_status_t algolens_string_rotation(const char *first, size_t first_len, const char *second, size_t second_len, int *out_is_rotation);
algolens_status_t algolens_string_periodicity(const char *text, size_t text_len, algolens_periodicity_result_t *out);
algolens_status_t algolens_run_length_encoding(const char *text, size_t text_len, algolens_rle_result_t *out);
algolens_status_t algolens_string_anagram_checking(const char *first, size_t first_len, const char *second, size_t second_len, int *out_is_anagram);
algolens_status_t algolens_isomorphic_strings(const char *first, size_t first_len, const char *second, size_t second_len, int *out_is_isomorphic);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_STRINGS_H */
