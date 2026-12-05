import java.util.*;

public class FindAllAnagrams {
    public static List<Integer> findAllAnagrams(String source, String pattern) {
        if (source == null || pattern == null) throw new IllegalArgumentException("Missing input");
        final int length = source.length();
        for (int index = 0; index < source.length(); ++index) {
            if (source.charAt(index) < 32 || source.charAt(index) > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        for (int index = 0; index < pattern.length(); ++index) {
            if (pattern.charAt(index) < 32 || pattern.charAt(index) > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        List<Integer> output = new ArrayList<>();
        int width = pattern.length();
        if (width == 0) {
            for (int index = 0; index < length; ++index) output.add(index);
            output.add(length);
            return output;
        }
        int[] deficit = new int[128];
        for (int index = 0; index < pattern.length(); ++index) ++deficit[pattern.charAt(index)];
        int missing = width;
        int left = 0;
        for (int right = 0; right < length; ++right) {
            if (deficit[source.charAt(right)]-- > 0) --missing;
            if (right - left + 1 == width) {
                if (missing == 0) output.add(left);
                if (++deficit[source.charAt(left++)] > 0) ++missing;
            }
        }
        return output;
    }
}
