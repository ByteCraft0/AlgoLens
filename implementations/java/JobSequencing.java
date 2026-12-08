import java.util.*;

public class JobSequencing {
    public static int maxProfit(int[][] jobs) {
        if (jobs.length == 0) return 0;
        int[][] sorted = Arrays.copyOf(jobs, jobs.length);
        Arrays.sort(sorted, (a, b) -> Integer.compare(b[1], a[1]));
        int maxD = 0;
        for (int[] j : sorted) maxD = Math.max(maxD, j[0]);
        maxD = Math.min(maxD, jobs.length);
        boolean[] used = new boolean[maxD];
        int profit = 0;
        for (int[] j : sorted) {
            for (int s = Math.min(maxD, j[0]) - 1; s >= 0; s--) {
                if (!used[s]) { used[s] = true; profit += j[1]; break; }
            }
        }
        return profit;
    }
}
