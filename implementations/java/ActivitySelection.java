import java.util.*;

public class ActivitySelection {
    public static int maxActivities(int[][] activities) {
        if (activities.length == 0) return 0;
        int[][] sorted = Arrays.copyOf(activities, activities.length);
        Arrays.sort(sorted, Comparator.comparingInt((int[] a) -> a[1]).thenComparingInt(a -> a[0]));
        int count = 1, lastFinish = sorted[0][1];
        for (int i = 1; i < sorted.length; i++) {
            if (sorted[i][0] >= lastFinish) { count++; lastFinish = sorted[i][1]; }
        }
        return count;
    }
}
