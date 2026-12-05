import java.util.*;

public class CountDistinctInWindow {
    public static List<Integer> countDistinctInWindow(int[] values, int k) {
        if (values == null) throw new IllegalArgumentException("Missing input");
        final int length = values.length;
        if (k < 1 || k > length) throw new IllegalArgumentException("Invalid k");
        List<Integer> output = new ArrayList<>();
        Map<Integer, Integer> counts = new HashMap<>();
        for (int right = 0; right < length; ++right) {
            counts.merge(values[right], 1, Integer::sum);
            if (right >= k) {
                if (counts.merge(values[right - k], -1, Integer::sum) == 0) counts.remove(values[right - k]);
            }
            if (right >= k - 1) output.add(counts.size());
        }
        return output;
    }
}
