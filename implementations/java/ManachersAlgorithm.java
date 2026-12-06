import java.util.*;

public class ManachersAlgorithm {
    public record Result(int start, int end, int length, String substring) {}

    public static Result manachersAlgorithm(String text) {
        if (text == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < text.length(); ++i) {
            char ch = text.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        int n = text.length();
        if (n == 0) return new Result(0, 0, 0, "");

        int tLen = 2 * n + 1;
        int[] t = new int[tLen];
        Arrays.fill(t, -1);
        for (int i = 0; i < n; ++i) t[2 * i + 1] = text.charAt(i);
        int[] radius = new int[tLen];

        int center = 0;
        int right = 0;
        int bestLen = 0;
        int bestStart = 0;

        for (int i = 0; i < tLen; ++i) {
            if (i < right) {
                radius[i] = Math.min(right - i, radius[2 * center - i]);
            }
            while (i - radius[i] - 1 >= 0 && i + radius[i] + 1 < tLen &&
                   t[i - radius[i] - 1] == t[i + radius[i] + 1]) {
                ++radius[i];
            }
            if (i + radius[i] > right) {
                center = i;
                right = i + radius[i];
            }
            if (radius[i] > bestLen) {
                bestLen = radius[i];
                bestStart = (i - radius[i]) / 2;
            }
        }

        return new Result(bestStart, bestStart + bestLen, bestLen, text.substring(bestStart, bestStart + bestLen));
    }
}
