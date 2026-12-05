import java.util.*;

public class SlidingWindowMinimum {
    public static List<Integer> slidingWindowMinimum(int[] values, int k) {
        if (values == null) throw new IllegalArgumentException("Missing input");
        final int length = values.length;
        if (k < 1 || k > length) throw new IllegalArgumentException("Invalid k");
        List<Integer> output = new ArrayList<>();
        Deque<Integer> queue = new ArrayDeque<>();
        for (int right = 0; right < length; ++right) {
            if (!queue.isEmpty() && queue.getFirst() <= right - k) queue.removeFirst();
            while (!queue.isEmpty() && values[queue.getLast()] > values[right]) {
                queue.removeLast();
            }
            queue.addLast(right);
            if (right >= k - 1) output.add(values[queue.getFirst()]);
        }
        return output;
    }
}
