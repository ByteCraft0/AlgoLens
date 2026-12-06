package org.algolens.strings;

import java.util.List;
import org.algolens.internal.strings.*;

public final class StringAlgorithms {
    private StringAlgorithms() {}

    public static List<Integer> naivePatternMatching(String text, String pattern) {
        return NaivePatternMatching.naivePatternMatching(text, pattern);
    }

    public static List<Integer> knuthMorrisPratt(String text, String pattern) {
        return KnuthMorrisPratt.knuthMorrisPratt(text, pattern);
    }

    public static List<Integer> rabinKarp(String text, String pattern) {
        return RabinKarp.rabinKarp(text, pattern);
    }

    public static List<Integer> zAlgorithm(String text, String pattern) {
        return ZAlgorithm.zAlgorithm(text, pattern);
    }

    public static List<Integer> boyerMoore(String text, String pattern) {
        return BoyerMoore.boyerMoore(text, pattern);
    }

    public static List<Integer> horspool(String text, String pattern) {
        return Horspool.horspool(text, pattern);
    }

    public static List<Integer> finiteAutomatonPatternMatching(String text, String pattern) {
        return FiniteAutomatonPatternMatching.finiteAutomatonPatternMatching(text, pattern);
    }

    public static ManachersAlgorithm.Result manachersAlgorithm(String text) {
        return ManachersAlgorithm.manachersAlgorithm(text);
    }

    public static String longestCommonPrefix(String[] strings) {
        return LongestCommonPrefix.longestCommonPrefix(strings);
    }

    public static LongestPalindromicSubstring.Result longestPalindromicSubstring(String text) {
        return LongestPalindromicSubstring.longestPalindromicSubstring(text);
    }

    public static boolean stringRotation(String first, String second) {
        return StringRotation.stringRotation(first, second);
    }

    public static StringPeriodicity.Result stringPeriodicity(String text) {
        return StringPeriodicity.stringPeriodicity(text);
    }

    public static List<RunLengthEncoding.Run> runLengthEncoding(String text) {
        return RunLengthEncoding.runLengthEncoding(text);
    }

    public static boolean stringAnagramChecking(String first, String second) {
        return StringAnagramChecking.stringAnagramChecking(first, second);
    }

    public static boolean isomorphicStrings(String first, String second) {
        return IsomorphicStrings.isomorphicStrings(first, second);
    }
}
