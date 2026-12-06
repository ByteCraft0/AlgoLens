import java.util.*;

public class FiniteAutomatonPatternMatching {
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

    public static List<Integer> finiteAutomatonPatternMatching(String text, String pattern) {
        validatePair(text, pattern);
        int n = text.length();
        int m = pattern.length();
        List<Integer> matches = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; ++i) matches.add(i);
            return matches;
        }
        if (m > n) return matches;

        final int alphabet = 128;
        int[][] delta = new int[m + 1][alphabet];
        delta[0][pattern.charAt(0)] = 1;
        int lps = 0;
        for (int state = 1; state <= m; ++state) {
            System.arraycopy(delta[lps], 0, delta[state], 0, alphabet);
            if (state < m) {
                char nextCh = pattern.charAt(state);
                delta[state][nextCh] = state + 1;
                lps = delta[lps][nextCh];
            }
        }

        int state = 0;
        for (int i = 0; i < n; ++i) {
            state = delta[state][text.charAt(i)];
            if (state == m) matches.add(i + 1 - m);
        }
        return matches;
    }
}
