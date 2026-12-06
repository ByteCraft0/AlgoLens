import java.util.*;

public class ZAlgorithm {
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

    public static List<Integer> zAlgorithm(String text, String pattern) {
        validatePair(text, pattern);
        int n = text.length();
        int m = pattern.length();
        List<Integer> matches = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; ++i) matches.add(i);
            return matches;
        }
        if (m > n) return matches;

        int total = m + 1 + n;
        int[] combined = new int[total];
        for (int i = 0; i < m; ++i) combined[i] = pattern.charAt(i);
        combined[m] = -1;
        for (int i = 0; i < n; ++i) combined[m + 1 + i] = text.charAt(i);

        int[] z = new int[total];
        int left = 0;
        int right = 0;
        for (int i = 1; i < total; ++i) {
            if (i <= right) {
                z[i] = Math.min(right - i + 1, z[i - left]);
            }
            while (i + z[i] < total && combined[z[i]] == combined[i + z[i]]) {
                ++z[i];
            }
            if (i + z[i] - 1 > right) {
                left = i;
                right = i + z[i] - 1;
            }
        }

        for (int i = m + 1; i < total; ++i) {
            if (z[i] == m) matches.add(i - m - 1);
        }
        return matches;
    }
}
