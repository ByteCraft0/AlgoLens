import java.util.*;

public class MinimumSizeSubarraySum {
    public record Result(int start, int end, int length) {}

    public static Result minimumSizeSubarraySum(int[] values, int target) {
        if (values == null) throw new IllegalArgumentException("Missing input");
        final int length = values.length;
        if (target < 1) throw new IllegalArgumentException("Invalid target");
        for (int value : values) {
            if (value <= 0) throw new IllegalArgumentException("Invalid array element");
        }
        int left = 0, start = 0, best = 0;
        long total = 0;
        for (int right = 0; right < length; ++right) {
            total += values[right];
            while (total >= target) {
                int size = right - left + 1;
                if (best == 0 || size < best) {
                    best = size;
                    start = left;
                }
                total -= values[left++];
            }
        }
        if (best == 0) return null;
        return new Result(start, start + best, best);
    }
}
