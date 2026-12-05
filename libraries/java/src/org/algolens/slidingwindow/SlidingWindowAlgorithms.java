package org.algolens.slidingwindow;

import java.util.List;
import org.algolens.internal.slidingwindow.*;

public final class SlidingWindowAlgorithms {
    private SlidingWindowAlgorithms() {}

    public static MaximumSumSubarrayK.Result maximumSumSubarrayK(int[] values, int k) {
        return MaximumSumSubarrayK.maximumSumSubarrayK(values, k);
    }

    public static MaximumAverageSubarray.Result maximumAverageSubarray(int[] values, int k) {
        return MaximumAverageSubarray.maximumAverageSubarray(values, k);
    }

    public static List<Integer> firstNegativeInWindow(int[] values, int k) {
        return FirstNegativeInWindow.firstNegativeInWindow(values, k);
    }

    public static List<Integer> countDistinctInWindow(int[] values, int k) {
        return CountDistinctInWindow.countDistinctInWindow(values, k);
    }

    public static List<Integer> slidingWindowMaximum(int[] values, int k) {
        return SlidingWindowMaximum.slidingWindowMaximum(values, k);
    }

    public static List<Integer> slidingWindowMinimum(int[] values, int k) {
        return SlidingWindowMinimum.slidingWindowMinimum(values, k);
    }

    public static MinimumSizeSubarraySum.Result minimumSizeSubarraySum(int[] values, int target) {
        return MinimumSizeSubarraySum.minimumSizeSubarraySum(values, target);
    }

    public static MaximumConsecutiveOnesIii.Result maximumConsecutiveOnesIii(int[] values, int k) {
        return MaximumConsecutiveOnesIii.maximumConsecutiveOnesIii(values, k);
    }

    public static FruitIntoBaskets.Result fruitIntoBaskets(int[] values) {
        return FruitIntoBaskets.fruitIntoBaskets(values);
    }

    public static LongestSubstringWithoutRepeating.Result longestSubstringWithoutRepeating(String source) {
        return LongestSubstringWithoutRepeating.longestSubstringWithoutRepeating(source);
    }

    public static LongestSubstringKDistinct.Result longestSubstringKDistinct(String source, int k) {
        return LongestSubstringKDistinct.longestSubstringKDistinct(source, k);
    }

    public static MinimumWindowSubstring.Result minimumWindowSubstring(String source, String pattern) {
        return MinimumWindowSubstring.minimumWindowSubstring(source, pattern);
    }

    public static LongestRepeatingCharacterReplacement.Result longestRepeatingCharacterReplacement(String source, int k) {
        return LongestRepeatingCharacterReplacement.longestRepeatingCharacterReplacement(source, k);
    }

    public static PermutationInString.Result permutationInString(String source, String pattern) {
        return PermutationInString.permutationInString(source, pattern);
    }

    public static List<Integer> findAllAnagrams(String source, String pattern) {
        return FindAllAnagrams.findAllAnagrams(source, pattern);
    }
}
