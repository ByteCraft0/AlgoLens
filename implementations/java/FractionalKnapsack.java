import java.util.*;

public class FractionalKnapsack {
    public static double maxValue(int capacity, int[][] items) {
        if (capacity <= 0 || items.length == 0) return 0.0;
        int[][] sorted = Arrays.copyOf(items, items.length);
        Arrays.sort(sorted, (a, b) -> Long.compare((long) b[1] * a[0], (long) a[1] * b[0]));
        int rem = capacity;
        double total = 0.0;
        for (int[] it : sorted) {
            if (rem <= 0) break;
            if (it[0] <= rem) { total += it[1]; rem -= it[0]; }
            else { total += it[1] * ((double) rem / it[0]); rem = 0; }
        }
        return total;
    }
}
