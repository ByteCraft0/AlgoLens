public class StringPeriodicity {
    public record Result(boolean isPeriodic, int period, int repetitions, String unit) {}

    public static Result stringPeriodicity(String text) {
        if (text == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < text.length(); ++i) {
            char ch = text.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        int n = text.length();
        if (n == 0) return new Result(false, 0, 0, "");

        int[] lps = new int[n];
        int len = 0;
        for (int i = 1; i < n;) {
            if (text.charAt(i) == text.charAt(len)) {
                lps[i++] = ++len;
            } else if (len > 0) {
                len = lps[len - 1];
            } else {
                lps[i++] = 0;
            }
        }

        int longestBorder = lps[n - 1];
        int candidate = n - longestBorder;
        if (longestBorder > 0 && n % candidate == 0) {
            return new Result(true, candidate, n / candidate, text.substring(0, candidate));
        }
        return new Result(false, n, 1, text);
    }
}
