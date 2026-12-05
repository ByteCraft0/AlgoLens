import java.util.*;

public class MaximumConsecutiveOnesIii {
    public record Result(int start, int end, int length) {}

    public static Result maximumConsecutiveOnesIii(int[] values, int k) {
        if (values == null) throw new IllegalArgumentException("Missing input");
        final int length = values.length;
        if (k < 0) throw new IllegalArgumentException("Invalid k");
        for (int value : values) {
            if (value != 0 && value != 1) throw new IllegalArgumentException("Invalid array element");
        }
        int left = 0, start = 0, best = 0;
        long total = 0;
        for (int right = 0; right < length; ++right) {
            if (values[right] == 0) ++total;
            while (total > k) {
                if (values[left++] == 0) --total;
            }
            int size = right - left + 1;
            if (size > best) {
                start = left;
                best = size;
            }
        }
        return new Result(start, start + best, best);
    }
}
