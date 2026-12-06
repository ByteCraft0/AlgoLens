public class StringRotation {
    public static boolean stringRotation(String first, String second) {
        if (first == null || second == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < first.length(); ++i) {
            char ch = first.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        for (int i = 0; i < second.length(); ++i) {
            char ch = second.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        if (first.length() != second.length()) return false;
        int n = first.length();
        if (n == 0) return true;

        int[] lps = new int[n];
        int len = 0;
        for (int i = 1; i < n;) {
            if (second.charAt(i) == second.charAt(len)) {
                lps[i++] = ++len;
            } else if (len > 0) {
                len = lps[len - 1];
            } else {
                lps[i++] = 0;
            }
        }

        int i = 0;
        int j = 0;
        int total = 2 * n;
        while (i < total) {
            if (first.charAt(i % n) == second.charAt(j)) {
                ++i;
                ++j;
                if (j == n) return true;
            } else if (j > 0) {
                j = lps[j - 1];
            } else {
                ++i;
            }
        }
        return false;
    }
}
