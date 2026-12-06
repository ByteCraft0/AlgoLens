#ifndef ALGOLENS_STRINGS_HPP
#define ALGOLENS_STRINGS_HPP

#include <string>
#include <vector>

namespace algolens { namespace strings {

std::vector<int> naive_pattern_matching(const std::string& text, const std::string& pattern);
std::vector<int> knuth_morris_pratt(const std::string& text, const std::string& pattern);
std::vector<int> rabin_karp(const std::string& text, const std::string& pattern);
std::vector<int> z_algorithm(const std::string& text, const std::string& pattern);
std::vector<int> boyer_moore(const std::string& text, const std::string& pattern);
std::vector<int> horspool(const std::string& text, const std::string& pattern);
std::vector<int> finite_automaton_pattern_matching(const std::string& text, const std::string& pattern);

struct ManachersAlgorithmResult {
    int start;
    int end;
    int length;
    std::string substring;
};
ManachersAlgorithmResult manachers_algorithm(const std::string& text);

std::string longest_common_prefix(const std::vector<std::string>& strings);

struct LongestPalindromicSubstringResult {
    int start;
    int end;
    int length;
    std::string substring;
};
LongestPalindromicSubstringResult longest_palindromic_substring(const std::string& text);

bool string_rotation(const std::string& first, const std::string& second);

struct StringPeriodicityResult {
    bool is_periodic;
    int period;
    int repetitions;
    std::string unit;
};
StringPeriodicityResult string_periodicity(const std::string& text);

struct RleRun {
    char ch;
    int count;
};
std::vector<RleRun> run_length_encoding(const std::string& text);

bool string_anagram_checking(const std::string& first, const std::string& second);
bool isomorphic_strings(const std::string& first, const std::string& second);

}} // namespace algolens::strings

#endif // ALGOLENS_STRINGS_HPP
