def subset_sum(items, target):
    if target < 0:
        return False
    dp = [False] * (target + 1)
    dp[0] = True
    for v in items:
        for s in range(target, v - 1, -1):
            if dp[s - v]:
                dp[s] = True
    return dp[target]
