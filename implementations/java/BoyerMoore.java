import java.util.*;

public class BoyerMoore {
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

    public static List<Integer> boyerMoore(String text, String pattern) {
        validatePair(text, pattern);
        int n = text.length();
        int m = pattern.length();
        List<Integer> matches = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; ++i) matches.add(i);
            return matches;
        }
        if (m > n) return matches;

        int[] badChar = new int[128];
        Arrays.fill(badChar, -1);
        for (int i = 0; i < m; ++i) {
            badChar[pattern.charAt(i)] = i;
        }

        int[] bpos = new int[m + 1];
        int[] shift = new int[m + 1];
        int i = m;
        int j = m + 1;
        bpos[i] = j;
        while (i > 0) {
            while (j <= m && pattern.charAt(i - 1) != pattern.charAt(j - 1)) {
                if (shift[j] == 0) shift[j] = j - i;
                j = bpos[j];
            }
            --i;
            --j;
            bpos[i] = j;
        }

        j = bpos[0];
        for (i = 0; i <= m; ++i) {
            if (shift[i] == 0) shift[i] = j;
            if (i == j) j = bpos[j];
        }

        int s = 0;
        while (s <= n - m) {
            int k = m - 1;
            while (k >= 0 && pattern.charAt(k) == text.charAt(s + k)) {
                --k;
            }
            if (k < 0) {
                matches.add(s);
                s += shift[0];
            } else {
                int bcShift = k - badChar[text.charAt(s + k)];
                int gsShift = shift[k + 1];
                s += Math.max(bcShift, gsShift);
            }
        }
        return matches;
    }
}
