public class SubsetSum {
    public static boolean canPartitionSum(int[] items, int target) {
        if (target < 0) return false;
        boolean[] dp = new boolean[target + 1];
        dp[0] = true;
        for (int v : items) {
            for (int s = target; s >= v; s--) if (dp[s - v]) dp[s] = true;
        }
        return dp[target];
    }
}
