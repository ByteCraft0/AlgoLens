public class StringAnagramChecking {
    public static boolean stringAnagramChecking(String first, String second) {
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
        int[] counts = new int[128];
        for (int i = 0; i < first.length(); ++i) {
            ++counts[first.charAt(i)];
            --counts[second.charAt(i)];
        }
        for (int c = 32; c <= 126; ++c) {
            if (counts[c] != 0) return false;
        }
        return true;
    }
}
