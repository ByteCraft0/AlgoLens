import java.util.*;

public class KnuthMorrisPratt {
    private static void validatePair(String text, String pattern) {
        if (text == null || pattern == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < text.length(); ++i) {
            char ch = text.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        for (int i = 0; i < pattern.length(); ++i) {
            char ch = pattern.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
    }

    public static List<Integer> knuthMorrisPratt(String text, String pattern) {
        validatePair(text, pattern);
        int n = text.length();
        int m = pattern.length();
        List<Integer> matches = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; ++i) matches.add(i);
            return matches;
        }
        if (m > n) return matches;

        int[] lps = new int[m];
        int len = 0;
        for (int i = 1; i < m;) {
            if (pattern.charAt(i) == pattern.charAt(len)) {
                lps[i++] = ++len;
            } else if (len > 0) {
                len = lps[len - 1];
            } else {
                lps[i++] = 0;
            }
        }

        int i = 0;
        int j = 0;
        while (i < n) {
            if (text.charAt(i) == pattern.charAt(j)) {
                ++i;
                ++j;
                if (j == m) {
                    matches.add(i - j);
                    j = lps[j - 1];
                }
            } else if (j > 0) {
                j = lps[j - 1];
            } else {
                ++i;
            }
        }
        return matches;
    }
}
