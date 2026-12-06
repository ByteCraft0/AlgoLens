public class LongestPalindromicSubstring {
    public record Result(int start, int end, int length, String substring) {}

    public static Result longestPalindromicSubstring(String text) {
        if (text == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < text.length(); ++i) {
            char ch = text.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        int n = text.length();
        if (n == 0) return new Result(0, 0, 0, "");

        int bestStart = 0;
        int bestLen = 1;
        for (int center = 0; center < n; ++center) {
            for (int offset = 0; offset <= 1; ++offset) {
                int left = center;
                int right = center + offset;
                while (left >= 0 && right < n && text.charAt(left) == text.charAt(right)) {
                    int len = right - left + 1;
                    if (len > bestLen) {
                        bestLen = len;
                        bestStart = left;
                    }
                    --left;
                    ++right;
                }
            }
        }
        return new Result(bestStart, bestStart + bestLen, bestLen, text.substring(bestStart, bestStart + bestLen));
    }
}
