import java.util.*;

public class FruitIntoBaskets {
    public record Result(int start, int end, int length) {}

    public static Result fruitIntoBaskets(int[] values) {
        if (values == null) throw new IllegalArgumentException("Missing input");
        final int length = values.length;
        int left = 0, start = 0, best = 0;
        Map<Integer, Integer> counts = new HashMap<>();
        for (int right = 0; right < length; ++right) {
            int entering = values[right];
            counts.merge(entering, 1, Integer::sum);
            while (counts.size() > 2) {
                int leaving = values[left++];
                if (counts.merge(leaving, -1, Integer::sum) == 0) counts.remove(leaving);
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
