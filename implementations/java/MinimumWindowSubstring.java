import java.util.*;

public class MinimumWindowSubstring {
    public record Result(int start, int end, int length, String substring) {}

    public static Result minimumWindowSubstring(String source, String pattern) {
        if (source == null || pattern == null) throw new IllegalArgumentException("Missing input");
        final int length = source.length();
        for (int index = 0; index < source.length(); ++index) {
            if (source.charAt(index) < 32 || source.charAt(index) > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        for (int index = 0; index < pattern.length(); ++index) {
            if (pattern.charAt(index) < 32 || pattern.charAt(index) > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        int width = pattern.length();
        if (width == 0) {
            return new Result(0, 0, 0, "");
        }
        int[] deficit = new int[128];
        for (int index = 0; index < pattern.length(); ++index) ++deficit[pattern.charAt(index)];
        int missing = width;
        int left = 0;
        int start = 0, best = 0;
        for (int right = 0; right < length; ++right) {
            if (deficit[source.charAt(right)]-- > 0) --missing;
            while (missing == 0) {
                int size = right - left + 1;
                if (best == 0 || size < best) {
                    start = left;
                    best = size;
                }
                if (++deficit[source.charAt(left++)] > 0) ++missing;
            }
        }
        if (!(best > 0)) return null;
        return new Result(start, start + best, best, source.substring(start, start + best));
    }
}
