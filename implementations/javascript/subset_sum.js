export function subsetSum(items, target) {
  if (target < 0) return false;
  const dp = Array(target + 1).fill(false);
  dp[0] = true;
  for (const v of items) {
    for (let s = target; s >= v; s--) if (dp[s - v]) dp[s] = true;
  }
  return dp[target];
}
