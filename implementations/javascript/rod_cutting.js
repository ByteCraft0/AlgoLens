export function rodCutting(length, prices) {
  const dp = Array(length + 1).fill(0);
  for (let len = 1; len <= length; len++) {
    for (let cut = 1; cut <= len; cut++) dp[len] = Math.max(dp[len], prices[cut - 1] + dp[len - cut]);
  }
  return dp[length];
}
