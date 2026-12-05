#ifndef ALGOLENS_SLIDING_WINDOW_HPP
#define ALGOLENS_SLIDING_WINDOW_HPP
#include <string>
#include <vector>

namespace algolens { namespace sliding_window {

struct MaximumSumSubarrayKResult {
    int start;
    int end;
    long long sum;
};
MaximumSumSubarrayKResult maximum_sum_subarray_k(const std::vector<int>& values, int k);

struct MaximumAverageSubarrayResult {
    int start;
    int end;
    double average;
};
MaximumAverageSubarrayResult maximum_average_subarray(const std::vector<int>& values, int k);
std::vector<int> first_negative_in_window(const std::vector<int>& values, int k);
std::vector<int> count_distinct_in_window(const std::vector<int>& values, int k);
std::vector<int> sliding_window_maximum(const std::vector<int>& values, int k);
std::vector<int> sliding_window_minimum(const std::vector<int>& values, int k);

struct MinimumSizeSubarraySumResult {
    int start; // -1 indicates no solution
    int end;
    int length;
};
MinimumSizeSubarraySumResult minimum_size_subarray_sum(const std::vector<int>& values, int target);

struct MaximumConsecutiveOnesIiiResult {
    int start;
    int end;
    int length;
};
MaximumConsecutiveOnesIiiResult maximum_consecutive_ones_iii(const std::vector<int>& values, int k);

struct FruitIntoBasketsResult {
    int start;
    int end;
    int length;
};
FruitIntoBasketsResult fruit_into_baskets(const std::vector<int>& values);

struct LongestSubstringWithoutRepeatingResult {
    int start;
    int end;
    int length;
    std::string substring;
};
LongestSubstringWithoutRepeatingResult longest_substring_without_repeating(const std::string& source);

struct LongestSubstringKDistinctResult {
    int start; // -1 indicates no solution
    int end;
    int length;
    std::string substring;
};
LongestSubstringKDistinctResult longest_substring_k_distinct(const std::string& source, int k);

struct MinimumWindowSubstringResult {
    int start; // -1 indicates no solution
    int end;
    int length;
    std::string substring;
};
MinimumWindowSubstringResult minimum_window_substring(const std::string& source, const std::string& pattern);

struct LongestRepeatingCharacterReplacementResult {
    int start;
    int end;
    int length;
    std::string substring;
};
LongestRepeatingCharacterReplacementResult longest_repeating_character_replacement(const std::string& source, int k);

struct PermutationInStringResult {
    bool found;
    int index;
};
PermutationInStringResult permutation_in_string(const std::string& source, const std::string& pattern);
std::vector<int> find_all_anagrams(const std::string& source, const std::string& pattern);

}} // namespace algolens::sliding_window
#endif
