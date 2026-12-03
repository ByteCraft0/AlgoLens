import java.util.ArrayList;
import java.util.List;

public class UniformBinarySearch {
    public static int uniformBinarySearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;

        List<Integer> delta = new ArrayList<>();
        long power = 1;
        while (true) {
            int d = (int) ((n + power) / (power * 2));
            delta.add(d);
            if (d == 0) break;
            power *= 2;
        }

        int i = delta.get(0) - 1;
        int k = 1;
        while (k < delta.size()) {
            if (i < 0) {
                if (delta.get(k) == 0) return -1;
                i += delta.get(k++);
            } else if (i >= n) {
                if (delta.get(k) == 0) return -1;
                i -= delta.get(k++);
            } else if (arr[i] == target) {
                return i;
            } else if (delta.get(k) == 0) {
                return -1;
            } else if (arr[i] < target) {
                i += delta.get(k++);
            } else {
                i -= delta.get(k++);
            }
        }
        return -1;
    }
}
