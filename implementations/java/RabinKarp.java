import java.util.*;

public class RabinKarp {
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

    public static List<Integer> rabinKarp(String text, String pattern) {
        validatePair(text, pattern);
        int n = text.length();
        int m = pattern.length();
        List<Integer> matches = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; ++i) matches.add(i);
            return matches;
        }
        if (m > n) return matches;

        final int base = 256;
        final int mod = 101;
        int highPow = 1;
        for (int i = 0; i + 1 < m; ++i) {
            highPow = (highPow * base) % mod;
        }

        int patternHash = 0;
        int windowHash = 0;
        for (int i = 0; i < m; ++i) {
            patternHash = (patternHash * base + pattern.charAt(i)) % mod;
            windowHash = (windowHash * base + text.charAt(i)) % mod;
        }

        for (int s = 0; s <= n - m; ++s) {
            if (windowHash == patternHash) {
                int j = 0;
                while (j < m && text.charAt(s + j) == pattern.charAt(j)) {
                    ++j;
                }
                if (j == m) matches.add(s);
            }
            if (s < n - m) {
                int outgoing = (text.charAt(s) * highPow) % mod;
                windowHash = (windowHash - outgoing + mod) % mod;
                windowHash = (windowHash * base + text.charAt(s + m)) % mod;
            }
        }
        return matches;
    }
}
