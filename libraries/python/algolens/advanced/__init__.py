"""AlgoLens Standalone Python 3 Advanced Algorithms Module (25 Curriculum APIs)."""

import heapq


def fibonacci_recursion(n):
    if n < 0 or n > 40:
        raise ValueError("n out of recursive bounds")
    if n <= 1:
        return n
    return fibonacci_recursion(n - 1) + fibonacci_recursion(n - 2)


def tower_of_hanoi(disks):
    if disks < 1 or disks > 16:
        raise ValueError("disks out of bounds")
    moves = []

    def solve(n, src, dst, aux):
        if n == 0:
            return
        solve(n - 1, src, aux, dst)
        moves.append((src, dst))
        solve(n - 1, aux, dst, src)

    solve(disks, "A", "C", "B")
    return moves


def recursive_subsets(items):
    res = []
    cur = []

    def dfs(idx):
        if idx == len(items):
            res.append(list(cur))
            return
        cur.append(items[idx])
        dfs(idx + 1)
        cur.pop()
        dfs(idx + 1)

    dfs(0)
    return res


def n_queens(n):
    if n < 1 or n > 12:
        return []
    queens = [-1] * n
    sols = []

    def safe(row, col):
        return all(queens[r] != col and abs(row - r) != abs(col - queens[r]) for r in range(row))

    def dfs(row):
        if row == n:
            sols.append(list(queens))
            return
        for col in range(n):
            if safe(row, col):
                queens[row] = col
                dfs(row + 1)
                queens[row] = -1

    dfs(0)
    return sols


def sudoku_solver(board):
    def valid(r, c, v):
        for i in range(9):
            if board[r][i] == v or board[i][c] == v:
                return False
            if board[3 * (r // 3) + i // 3][3 * (c // 3) + i % 3] == v:
                return False
        return True

    for r in range(9):
        for c in range(9):
            v = board[r][c]
            if not isinstance(v, int) or v < 0 or v > 9:
                raise ValueError("Invalid Sudoku cell value")
            if v != 0:
                board[r][c] = 0
                if not valid(r, c, v):
                    board[r][c] = v
                    raise ValueError("Invalid initial clue")
                board[r][c] = v

    def dfs():
        for r in range(9):
            for c in range(9):
                if board[r][c] == 0:
                    for v in range(1, 10):
                        if valid(r, c, v):
                            board[r][c] = v
                            if dfs():
                                return True
                            board[r][c] = 0
                    return False
        return True

    return dfs()


def rat_in_a_maze(maze):
    if not maze or not maze[0]:
        return []
    rows, cols = len(maze), len(maze[0])
    vis = [[False] * cols for _ in range(rows)]
    path = []

    def dfs(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols or maze[r][c] != 1 or vis[r][c]:
            return False
        vis[r][c] = True
        path.append((r, c))
        if r == rows - 1 and c == cols - 1:
            return True
        for dr, dc in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            if dfs(r + dr, c + dc):
                return True
        path.pop()
        vis[r][c] = False
        return False

    return path if dfs(0, 0) else []


def permutations(items):
    s = sorted(items)
    used = [False] * len(s)
    cur = []
    out = []

    def dfs():
        if len(cur) == len(s):
            out.append(list(cur))
            return
        for i, val in enumerate(s):
            if used[i] or (i > 0 and s[i] == s[i - 1] and not used[i - 1]):
                continue
            used[i] = True
            cur.append(val)
            dfs()
            cur.pop()
            used[i] = False

    dfs()
    return out


def combination_sum(candidates, target):
    if target < 0:
        raise ValueError("target must be nonnegative")
    cands = sorted(set(candidates))
    if any(c <= 0 for c in cands):
        raise ValueError("candidates must be positive")
    out, cur = [], []

    def dfs(start, rem):
        if rem == 0:
            out.append(list(cur))
            return
        for i in range(start, len(cands)):
            if cands[i] > rem:
                break
            cur.append(cands[i])
            dfs(i, rem - cands[i])
            cur.pop()

    dfs(0, target)
    return out


def word_search(grid, word):
    if not word:
        return True
    if not grid or not grid[0]:
        return False
    rows, cols = len(grid), len(grid[0])
    vis = [[False] * cols for _ in range(rows)]

    def dfs(r, c, idx):
        if idx == len(word):
            return True
        if r < 0 or r >= rows or c < 0 or c >= cols or vis[r][c] or grid[r][c] != word[idx]:
            return False
        vis[r][c] = True
        ok = any(dfs(r + dr, c + dc, idx + 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        vis[r][c] = False
        return ok

    return any(grid[r][c] == word[0] and dfs(r, c, 0) for r in range(rows) for c in range(cols))


def activity_selection(activities):
    for s, f in activities:
        if f < s:
            raise ValueError("invalid interval")
    accepted = []
    last_f = float("-inf")
    for s, f in sorted(activities, key=lambda x: (x[1], x[0])):
        if s >= last_f:
            accepted.append((s, f))
            last_f = f
    return accepted


def fractional_knapsack(capacity, items):
    if capacity < 0:
        raise ValueError("negative capacity")
    for w, v in items:
        if w <= 0 or v < 0:
            raise ValueError("invalid item")
    rem = capacity
    total = 0.0
    for w, v in sorted(items, key=lambda x: x[1] / x[0], reverse=True):
        if rem <= 0:
            break
        if w <= rem:
            total += v
            rem -= w
        else:
            total += v * (rem / w)
            rem = 0
    return total


def job_sequencing(jobs):
    if not jobs:
        return 0, 0
    for d, p in jobs:
        if d < 0 or p < 0:
            raise ValueError("invalid job")
    sorted_jobs = sorted(jobs, key=lambda x: x[1], reverse=True)
    max_d = min(len(jobs), max(d for d, _ in sorted_jobs))
    used = [False] * max_d
    profit = count = 0
    for d, p in sorted_jobs:
        for s in range(min(max_d, d) - 1, -1, -1):
            if not used[s]:
                used[s] = True
                profit += p
                count += 1
                break
    return profit, count


def huffman_coding(freqs):
    if any(f <= 0 for f in freqs):
        raise ValueError("frequencies must be positive")
    if not freqs:
        return 0
    if len(freqs) == 1:
        return freqs[0]
    pq = list(freqs)
    heapq.heapify(pq)
    total = 0
    while len(pq) > 1:
        m = heapq.heappop(pq) + heapq.heappop(pq)
        total += m
        heapq.heappush(pq, m)
    return total


def jump_game(nums):
    max_reach = 0
    for i, jump in enumerate(nums):
        if jump < 0:
            raise ValueError("negative jump")
        if i > max_reach:
            return False
        max_reach = max(max_reach, i + jump)
        if max_reach >= len(nums) - 1:
            return True
    return True


def minimum_platforms(arrivals, departures):
    if len(arrivals) != len(departures):
        raise ValueError("length mismatch")
    for a, d in zip(arrivals, departures):
        if d < a:
            raise ValueError("departure < arrival")
    arr, dep = sorted(arrivals), sorted(departures)
    i = j = active = best = 0
    while i < len(arr) and j < len(dep):
        if arr[i] <= dep[j]:
            active += 1
            best = max(best, active)
            i += 1
        else:
            active -= 1
            j += 1
    return best


def fibonacci_dp(n):
    if n < 0:
        raise ValueError("n must be nonnegative")
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b


def zero_one_knapsack(capacity, weights, values):
    if capacity < 0 or len(weights) != len(values):
        raise ValueError("invalid knapsack input")
    dp = [0] * (capacity + 1)
    for w_i, v_i in zip(weights, values):
        if w_i <= 0 or v_i < 0:
            raise ValueError("invalid item")
        for w in range(capacity, w_i - 1, -1):
            dp[w] = max(dp[w], dp[w - w_i] + v_i)
    return dp[capacity]


def longest_common_subsequence(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = 1 + dp[i - 1][j - 1] if a[i - 1] == b[j - 1] else max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]


def longest_increasing_subsequence(nums):
    if not nums:
        return 0
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)


def edit_distance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = dp[i - 1][j - 1] if a[i - 1] == b[j - 1] else 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[m][n]


def coin_change_minimum(coins, amount):
    if amount < 0 or any(c <= 0 for c in coins):
        raise ValueError("invalid coin change input")
    inf = 10**9
    dp = [inf] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] != inf:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return -1 if dp[amount] == inf else dp[amount]


def coin_change_count(coins, amount):
    if amount < 0 or any(c <= 0 for c in coins):
        raise ValueError("invalid coin change input")
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:
        for a in range(c, amount + 1):
            dp[a] += dp[a - c]
    return dp[amount]


def matrix_chain_multiplication(dims):
    if len(dims) < 2 or any(d <= 0 for d in dims):
        raise ValueError("invalid dimensions")
    n = len(dims) - 1
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            dp[i][j] = 10**18
            for k in range(i, j):
                dp[i][j] = min(dp[i][j], dp[i][k] + dp[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1])
    return dp[0][n - 1]


def rod_cutting(length, prices):
    if length < 0 or len(prices) < length or any(p < 0 for p in prices):
        raise ValueError("invalid rod cutting input")
    dp = [0] * (length + 1)
    for l in range(1, length + 1):
        dp[l] = max(prices[c - 1] + dp[l - c] for c in range(1, l + 1))
    return dp[length]


def subset_sum(items, target):
    if target < 0 or any(v < 0 for v in items):
        raise ValueError("invalid subset sum input")
    dp = [False] * (target + 1)
    dp[0] = True
    for v in items:
        for s in range(target, v - 1, -1):
            if dp[s - v]:
                dp[s] = True
    return dp[target]


__all__ = [
    "fibonacci_recursion", "tower_of_hanoi", "recursive_subsets",
    "n_queens", "sudoku_solver", "rat_in_a_maze", "permutations", "combination_sum", "word_search",
    "activity_selection", "fractional_knapsack", "job_sequencing", "huffman_coding", "jump_game", "minimum_platforms",
    "fibonacci_dp", "zero_one_knapsack", "longest_common_subsequence", "longest_increasing_subsequence",
    "edit_distance", "coin_change_minimum", "coin_change_count", "matrix_chain_multiplication",
    "rod_cutting", "subset_sum",
]
