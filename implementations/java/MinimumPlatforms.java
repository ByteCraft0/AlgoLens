import java.util.*;

public class MinimumPlatforms {
    public static int minPlatforms(int[] arrivals, int[] departures) {
        int[] arr = Arrays.copyOf(arrivals, arrivals.length);
        int[] dep = Arrays.copyOf(departures, departures.length);
        Arrays.sort(arr);
        Arrays.sort(dep);
        int i = 0, j = 0, active = 0, best = 0;
        while (i < arr.length && j < dep.length) {
            if (arr[i] <= dep[j]) { active++; best = Math.max(best, active); i++; }
            else { active--; j++; }
        }
        return best;
    }
}
