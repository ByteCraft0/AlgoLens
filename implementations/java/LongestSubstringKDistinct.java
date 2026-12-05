import java.util.*;

public class LongestSubstringKDistinct {
    public record Result(int start, int end, int length, String substring) {}

    public static Result longestSubstringKDistinct(String source, int k) {
        if (source == null) throw new IllegalArgumentException("Missing input");
        final int length = source.length();
        for (int index = 0; index < source.length(); ++index) {
            if (source.charAt(index) < 32 || source.charAt(index) > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        if (k < 0) throw new IllegalArgumentException("Invalid k");
        int left = 0, start = 0, best = 0;
        Map<Integer, Integer> counts = new HashMap<>();
        for (int right = 0; right < length; ++right) {
            int entering = source.charAt(right);
            counts.merge(entering, 1, Integer::sum);
            while (counts.size() > k) {
                int leaving = source.charAt(left++);
                if (counts.merge(leaving, -1, Integer::sum) == 0) counts.remove(leaving);
            }
            int size = right - left + 1;
            if (counts.size() == k && size > best) {
                start = left;
                best = size;
            }
        }
        if (best == 0 && k > 0) return null;
        return new Result(start, start + best, best, source.substring(start, start + best));
    }
}
