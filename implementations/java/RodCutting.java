public class RodCutting {
    public static int maxRevenue(int length, int[] prices) {
        int[] dp = new int[length + 1];
        for (int len = 1; len <= length; len++) {
            for (int cut = 1; cut <= len; cut++) dp[len] = Math.max(dp[len], prices[cut - 1] + dp[len - cut]);
        }
        return dp[length];
    }
}
