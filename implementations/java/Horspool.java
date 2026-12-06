import java.util.*;

public class Horspool {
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

    public static List<Integer> horspool(String text, String pattern) {
        validatePair(text, pattern);
        int n = text.length();
        int m = pattern.length();
        List<Integer> matches = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; ++i) matches.add(i);
            return matches;
        }
        if (m > n) return matches;

        int[] shift = new int[128];
        Arrays.fill(shift, m);
        for (int i = 0; i + 1 < m; ++i) {
            shift[pattern.charAt(i)] = m - 1 - i;
        }

        int s = 0;
        while (s <= n - m) {
            int j = m - 1;
            while (j >= 0 && pattern.charAt(j) == text.charAt(s + j)) {
                --j;
            }
            if (j < 0) matches.add(s);
            s += shift[text.charAt(s + m - 1)];
        }
        return matches;
    }
}
