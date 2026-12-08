def rod_cutting(length, prices):
    dp = [0] * (length + 1)
    for l in range(1, length + 1):
        dp[l] = max(prices[c - 1] + dp[l - c] for c in range(1, l + 1))
    return dp[length]
