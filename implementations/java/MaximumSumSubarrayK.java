import java.util.*;

public class MaximumSumSubarrayK {
    public record Result(int start, int end, long sum) {}

    public static Result maximumSumSubarrayK(int[] values, int k) {
        if (values == null) throw new IllegalArgumentException("Missing input");
        final int length = values.length;
        if (k < 1 || k > length) throw new IllegalArgumentException("Invalid k");
        long total = 0;
        for (int index = 0; index < k; ++index) total += values[index];
        long best = total;
        int start = 0;
        for (int right = k; right < length; ++right) {
            total += (long) values[right] - values[right - k];
            if (total > best) {
                best = total;
                start = right - k + 1;
            }
        }
        return new Result(start, start + k, best);
    }
}
