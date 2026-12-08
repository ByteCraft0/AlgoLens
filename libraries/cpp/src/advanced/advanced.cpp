#include "algolens/advanced.hpp"
#include <algorithm>
#include <cmath>
#include <functional>
#include <limits>
#include <queue>
#include <stdexcept>

namespace algolens {
namespace advanced {

static std::int64_t fib_rec(int n) {
    if (n <= 1) return n;
    return fib_rec(n - 1) + fib_rec(n - 2);
}

AdvancedResult fibonacci_recursion(int n) {
    if (n < 0 || n > 40) throw std::invalid_argument("n out of recursive bounds");
    AdvancedResult res;
    res.scalar = fib_rec(n);
    res.flag = true;
    return res;
}

static void hanoi_rec(int n, int from, int to, int aux, std::vector<int>& moves) {
    if (n == 0) return;
    hanoi_rec(n - 1, from, aux, to, moves);
    moves.push_back(from);
    moves.push_back(to);
    hanoi_rec(n - 1, aux, to, from, moves);
}

AdvancedResult tower_of_hanoi(int disks) {
    if (disks < 1 || disks > 16) throw std::invalid_argument("disks out of range");
    AdvancedResult res;
    hanoi_rec(disks, 'A', 'C', 'B', res.values);
    res.count = static_cast<int>(res.values.size() / 2);
    res.flag = true;
    return res;
}

AdvancedResult recursive_subsets(const std::vector<int>& items) {
    if (items.size() > 20) throw std::invalid_argument("too many items");
    AdvancedResult res;
    res.count = 1 << static_cast<int>(items.size());
    res.scalar = res.count;
    res.flag = true;
    return res;
}

static bool nq_safe(const std::vector<int>& q, int row, int col) {
    for (int r = 0; r < row; ++r) {
        if (q[r] == col || std::abs(row - r) == std::abs(col - q[r])) return false;
    }
    return true;
}

static void nq_dfs(int n, int row, std::vector<int>& q, int& cnt, std::vector<int>& first) {
    if (row == n) {
        if (cnt == 0) first = q;
        cnt++;
        return;
    }
    for (int col = 0; col < n; ++col) {
        if (nq_safe(q, row, col)) {
            q[row] = col;
            nq_dfs(n, row + 1, q, cnt, first);
            q[row] = -1;
        }
    }
}

AdvancedResult n_queens(int n) {
    if (n < 1 || n > 12) throw std::invalid_argument("n out of range");
    AdvancedResult res;
    std::vector<int> q(n, -1);
    nq_dfs(n, 0, q, res.count, res.values);
    res.flag = res.count > 0;
    return res;
}

static bool sdk_valid(const std::vector<std::vector<int>>& b, int r, int c, int v) {
    for (int i = 0; i < 9; ++i) {
        if (b[r][i] == v || b[i][c] == v) return false;
        if (b[3 * (r / 3) + i / 3][3 * (c / 3) + i % 3] == v) return false;
    }
    return true;
}

static bool sdk_dfs(std::vector<std::vector<int>>& b) {
    for (int r = 0; r < 9; ++r) {
        for (int c = 0; c < 9; ++c) {
            if (b[r][c] != 0) continue;
            for (int v = 1; v <= 9; ++v) {
                if (sdk_valid(b, r, c, v)) {
                    b[r][c] = v;
                    if (sdk_dfs(b)) return true;
                    b[r][c] = 0;
                }
            }
            return false;
        }
    }
    return true;
}

AdvancedResult sudoku_solver(std::vector<std::vector<int>>& board) {
    if (board.size() != 9) throw std::invalid_argument("board must be 9x9");
    for (int r = 0; r < 9; ++r) {
        if (board[r].size() != 9) throw std::invalid_argument("board must be 9x9");
        for (int c = 0; c < 9; ++c) {
            int v = board[r][c];
            if (v < 0 || v > 9) throw std::invalid_argument("cell out of range");
            if (v != 0) {
                board[r][c] = 0;
                if (!sdk_valid(board, r, c, v)) { board[r][c] = v; throw std::invalid_argument("invalid clue"); }
                board[r][c] = v;
            }
        }
    }
    AdvancedResult res;
    res.flag = sdk_dfs(board);
    return res;
}

static bool maze_dfs(const std::vector<std::vector<int>>& m, int r, int c, std::vector<std::vector<bool>>& vis, int& len) {
    int rows = static_cast<int>(m.size()), cols = static_cast<int>(m[0].size());
    if (r < 0 || r >= rows || c < 0 || c >= cols || m[r][c] != 1 || vis[r][c]) return false;
    vis[r][c] = true;
    len++;
    if (r == rows - 1 && c == cols - 1) return true;
    if (maze_dfs(m, r + 1, c, vis, len) || maze_dfs(m, r, c + 1, vis, len) ||
        maze_dfs(m, r - 1, c, vis, len) || maze_dfs(m, r, c - 1, vis, len)) return true;
    len--;
    vis[r][c] = false;
    return false;
}

AdvancedResult rat_in_a_maze(const std::vector<std::vector<int>>& maze) {
    if (maze.empty() || maze[0].empty()) throw std::invalid_argument("empty maze");
    std::vector<std::vector<bool>> vis(maze.size(), std::vector<bool>(maze[0].size(), false));
    AdvancedResult res;
    res.flag = maze_dfs(maze, 0, 0, vis, res.count);
    if (!res.flag) res.count = 0;
    return res;
}

static void perm_dfs(const std::vector<int>& s, std::vector<bool>& used, std::size_t d, int& cnt) {
    if (d == s.size()) { cnt++; return; }
    for (std::size_t i = 0; i < s.size(); ++i) {
        if (used[i] || (i > 0 && s[i] == s[i - 1] && !used[i - 1])) continue;
        used[i] = true;
        perm_dfs(s, used, d + 1, cnt);
        used[i] = false;
    }
}

AdvancedResult permutations(std::vector<int> items) {
    if (items.size() > 10) throw std::invalid_argument("too many items");
    std::sort(items.begin(), items.end());
    AdvancedResult res;
    std::vector<bool> used(items.size(), false);
    perm_dfs(items, used, 0, res.count);
    res.flag = true;
    return res;
}

static void cs_dfs(const std::vector<int>& c, std::size_t idx, int rem, int& cnt) {
    if (rem == 0) { cnt++; return; }
    for (std::size_t i = idx; i < c.size(); ++i) {
        if (c[i] > rem) break;
        cs_dfs(c, i, rem - c[i], cnt);
    }
}

AdvancedResult combination_sum(std::vector<int> candidates, int target) {
    if (target < 0) throw std::invalid_argument("negative target");
    for (int v : candidates) if (v <= 0) throw std::invalid_argument("candidates must be positive");
    std::sort(candidates.begin(), candidates.end());
    candidates.erase(std::unique(candidates.begin(), candidates.end()), candidates.end());
    AdvancedResult res;
    cs_dfs(candidates, 0, target, res.count);
    res.flag = res.count > 0;
    return res;
}

static bool ws_dfs(const std::vector<std::string>& g, int r, int c, const std::string& w, std::size_t idx, std::vector<std::vector<bool>>& vis) {
    if (idx == w.size()) return true;
    int rows = static_cast<int>(g.size()), cols = static_cast<int>(g[0].size());
    if (r < 0 || r >= rows || c < 0 || c >= cols || vis[r][c] || g[r][c] != w[idx]) return false;
    vis[r][c] = true;
    bool ok = ws_dfs(g, r + 1, c, w, idx + 1, vis) || ws_dfs(g, r - 1, c, w, idx + 1, vis) ||
              ws_dfs(g, r, c + 1, w, idx + 1, vis) || ws_dfs(g, r, c - 1, w, idx + 1, vis);
    vis[r][c] = false;
    return ok;
}

AdvancedResult word_search(const std::vector<std::string>& grid, const std::string& word) {
    AdvancedResult res;
    if (word.empty()) { res.flag = true; return res; }
    if (grid.empty() || grid[0].empty()) return res;
    std::vector<std::vector<bool>> vis(grid.size(), std::vector<bool>(grid[0].size(), false));
    for (int r = 0; r < static_cast<int>(grid.size()) && !res.flag; ++r) {
        for (int c = 0; c < static_cast<int>(grid[0].size()) && !res.flag; ++c) {
            if (grid[r][c] == word[0] && ws_dfs(grid, r, c, word, 0, vis)) res.flag = true;
        }
    }
    return res;
}

AdvancedResult activity_selection(std::vector<std::pair<int, int>> activities) {
    AdvancedResult res;
    if (activities.empty()) { res.flag = true; return res; }
    for (const auto& a : activities) if (a.second < a.first) throw std::invalid_argument("invalid interval");
    std::sort(activities.begin(), activities.end(), [](const auto& a, const auto& b) {
        return a.second != b.second ? a.second < b.second : a.first < b.first;
    });
    res.count = 1;
    int lastFinish = activities[0].second;
    for (std::size_t i = 1; i < activities.size(); ++i) {
        if (activities[i].first >= lastFinish) { res.count++; lastFinish = activities[i].second; }
    }
    res.flag = true;
    return res;
}

AdvancedResult fractional_knapsack(int capacity, std::vector<std::pair<int, int>> items) {
    if (capacity < 0) throw std::invalid_argument("negative capacity");
    for (const auto& it : items) if (it.first <= 0 || it.second < 0) throw std::invalid_argument("invalid item");
    std::sort(items.begin(), items.end(), [](const auto& a, const auto& b) {
        return static_cast<long long>(b.second) * a.first < static_cast<long long>(a.second) * b.first;
    });
    AdvancedResult res;
    int rem = capacity;
    for (const auto& it : items) {
        if (rem <= 0) break;
        if (it.first <= rem) { res.decimal_value += it.second; rem -= it.first; }
        else { res.decimal_value += it.second * (static_cast<double>(rem) / it.first); rem = 0; }
    }
    res.flag = true;
    return res;
}

AdvancedResult job_sequencing(std::vector<std::pair<int, int>> jobs) {
    AdvancedResult res;
    if (jobs.empty()) { res.flag = true; return res; }
    int maxD = 0;
    for (const auto& j : jobs) {
        if (j.first < 0 || j.second < 0) throw std::invalid_argument("invalid job");
        if (j.first > maxD) maxD = j.first;
    }
    maxD = std::min(maxD, static_cast<int>(jobs.size()));
    std::sort(jobs.begin(), jobs.end(), [](const auto& a, const auto& b) { return a.second > b.second; });
    std::vector<bool> used(maxD, false);
    for (const auto& j : jobs) {
        for (int s = std::min(maxD, j.first) - 1; s >= 0; --s) {
            if (!used[s]) { used[s] = true; res.scalar += j.second; res.count++; break; }
        }
    }
    res.flag = true;
    return res;
}

AdvancedResult huffman_coding(const std::vector<int>& freqs) {
    AdvancedResult res;
    for (int f : freqs) if (f <= 0) throw std::invalid_argument("frequency must be positive");
    if (freqs.empty()) { res.flag = true; return res; }
    if (freqs.size() == 1) { res.scalar = freqs[0]; res.flag = true; return res; }
    std::priority_queue<std::int64_t, std::vector<std::int64_t>, std::greater<std::int64_t>> pq;
    for (int f : freqs) pq.push(f);
    while (pq.size() > 1) {
        auto a = pq.top(); pq.pop();
        auto b = pq.top(); pq.pop();
        auto m = a + b;
        res.scalar += m;
        pq.push(m);
    }
    res.flag = true;
    return res;
}

AdvancedResult jump_game(const std::vector<int>& nums) {
    AdvancedResult res;
    std::size_t maxReach = 0;
    for (std::size_t i = 0; i < nums.size(); ++i) {
        if (nums[i] < 0) throw std::invalid_argument("negative jump");
        if (i > maxReach) { res.flag = false; return res; }
        maxReach = std::max(maxReach, i + static_cast<std::size_t>(nums[i]));
        if (maxReach + 1 >= nums.size()) { res.flag = true; return res; }
    }
    res.flag = true;
    return res;
}

AdvancedResult minimum_platforms(std::vector<int> arrivals, std::vector<int> departures) {
    if (arrivals.size() != departures.size()) throw std::invalid_argument("size mismatch");
    for (std::size_t i = 0; i < arrivals.size(); ++i) {
        if (departures[i] < arrivals[i]) throw std::invalid_argument("departure < arrival");
    }
    std::sort(arrivals.begin(), arrivals.end());
    std::sort(departures.begin(), departures.end());
    AdvancedResult res;
    std::size_t i = 0, j = 0;
    int active = 0;
    while (i < arrivals.size() && j < departures.size()) {
        if (arrivals[i] <= departures[j]) { active++; res.count = std::max(res.count, active); i++; }
        else { active--; j++; }
    }
    res.flag = true;
    return res;
}

AdvancedResult fibonacci_dp(int n) {
    if (n < 0 || n > 92) throw std::invalid_argument("n out of int64 range");
    AdvancedResult res;
    if (n <= 1) { res.scalar = n; res.flag = true; return res; }
    std::int64_t a = 0, b = 1;
    for (int i = 2; i <= n; ++i) { auto nxt = a + b; a = b; b = nxt; }
    res.scalar = b;
    res.flag = true;
    return res;
}

AdvancedResult zero_one_knapsack(int capacity, const std::vector<int>& weights, const std::vector<int>& values) {
    if (capacity < 0 || weights.size() != values.size()) throw std::invalid_argument("invalid knapsack input");
    std::vector<int> dp(capacity + 1, 0);
    for (std::size_t i = 0; i < weights.size(); ++i) {
        if (weights[i] <= 0 || values[i] < 0) throw std::invalid_argument("invalid item");
        for (int w = capacity; w >= weights[i]; --w) dp[w] = std::max(dp[w], dp[w - weights[i]] + values[i]);
    }
    AdvancedResult res;
    res.count = dp[capacity];
    res.scalar = dp[capacity];
    res.flag = true;
    return res;
}

AdvancedResult longest_common_subsequence(const std::string& a, const std::string& b) {
    std::size_t m = a.size(), n = b.size();
    std::vector<std::vector<int>> dp(m + 1, std::vector<int>(n + 1, 0));
    for (std::size_t i = 1; i <= m; ++i) {
        for (std::size_t j = 1; j <= n; ++j) {
            dp[i][j] = (a[i - 1] == b[j - 1]) ? 1 + dp[i - 1][j - 1] : std::max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    AdvancedResult res;
    res.count = dp[m][n];
    res.scalar = dp[m][n];
    res.flag = true;
    return res;
}

AdvancedResult longest_increasing_subsequence(const std::vector<int>& nums) {
    AdvancedResult res;
    if (nums.empty()) { res.flag = true; return res; }
    std::vector<int> dp(nums.size(), 1);
    for (std::size_t i = 0; i < nums.size(); ++i) {
        for (std::size_t j = 0; j < i; ++j) if (nums[j] < nums[i]) dp[i] = std::max(dp[i], dp[j] + 1);
        res.count = std::max(res.count, dp[i]);
    }
    res.scalar = res.count;
    res.flag = true;
    return res;
}

AdvancedResult edit_distance(const std::string& a, const std::string& b) {
    std::size_t m = a.size(), n = b.size();
    std::vector<std::vector<int>> dp(m + 1, std::vector<int>(n + 1, 0));
    for (std::size_t i = 0; i <= m; ++i) dp[i][0] = static_cast<int>(i);
    for (std::size_t j = 0; j <= n; ++j) dp[0][j] = static_cast<int>(j);
    for (std::size_t i = 1; i <= m; ++i) {
        for (std::size_t j = 1; j <= n; ++j) {
            dp[i][j] = (a[i - 1] == b[j - 1]) ? dp[i - 1][j - 1]
                : 1 + std::min({dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]});
        }
    }
    AdvancedResult res;
    res.count = dp[m][n];
    res.scalar = dp[m][n];
    res.flag = true;
    return res;
}

AdvancedResult coin_change_minimum(const std::vector<int>& coins, int amount) {
    if (amount < 0) throw std::invalid_argument("negative amount");
    for (int c : coins) if (c <= 0) throw std::invalid_argument("coin must be positive");
    const int INF = std::numeric_limits<int>::max();
    std::vector<int> dp(amount + 1, INF);
    dp[0] = 0;
    for (int a = 1; a <= amount; ++a) {
        for (int c : coins) if (c <= a && dp[a - c] != INF) dp[a] = std::min(dp[a], dp[a - c] + 1);
    }
    AdvancedResult res;
    res.flag = (dp[amount] != INF);
    res.count = res.flag ? dp[amount] : -1;
    res.scalar = res.count;
    return res;
}

AdvancedResult coin_change_count(const std::vector<int>& coins, int amount) {
    if (amount < 0) throw std::invalid_argument("negative amount");
    for (int c : coins) if (c <= 0) throw std::invalid_argument("coin must be positive");
    std::vector<std::int64_t> dp(amount + 1, 0);
    dp[0] = 1;
    for (int c : coins) for (int a = c; a <= amount; ++a) dp[a] += dp[a - c];
    AdvancedResult res;
    res.scalar = dp[amount];
    res.flag = true;
    return res;
}

AdvancedResult matrix_chain_multiplication(const std::vector<int>& dims) {
    if (dims.size() < 2) throw std::invalid_argument("need at least 2 dims");
    for (int d : dims) if (d <= 0) throw std::invalid_argument("dims must be positive");
    int n = static_cast<int>(dims.size()) - 1;
    std::vector<std::vector<std::int64_t>> dp(n, std::vector<std::int64_t>(n, 0));
    for (int len = 2; len <= n; ++len) {
        for (int i = 0; i <= n - len; ++i) {
            int j = i + len - 1;
            dp[i][j] = std::numeric_limits<std::int64_t>::max();
            for (int k = i; k < j; ++k) {
                dp[i][j] = std::min(dp[i][j], dp[i][k] + dp[k + 1][j] + static_cast<std::int64_t>(dims[i]) * dims[k + 1] * dims[j + 1]);
            }
        }
    }
    AdvancedResult res;
    res.scalar = dp[0][n - 1];
    res.flag = true;
    return res;
}

AdvancedResult rod_cutting(int length, const std::vector<int>& prices) {
    if (length < 0 || static_cast<int>(prices.size()) < length) throw std::invalid_argument("invalid rod length");
    for (int p : prices) if (p < 0) throw std::invalid_argument("negative price");
    std::vector<int> dp(length + 1, 0);
    for (int len = 1; len <= length; ++len) {
        for (int cut = 1; cut <= len; ++cut) dp[len] = std::max(dp[len], prices[cut - 1] + dp[len - cut]);
    }
    AdvancedResult res;
    res.count = dp[length];
    res.scalar = dp[length];
    res.flag = true;
    return res;
}

AdvancedResult subset_sum(const std::vector<int>& items, int target) {
    if (target < 0) throw std::invalid_argument("negative target");
    std::vector<bool> dp(target + 1, false);
    dp[0] = true;
    for (int v : items) {
        if (v < 0) throw std::invalid_argument("negative item");
        for (int s = target; s >= v; --s) if (dp[s - v]) dp[s] = true;
    }
    AdvancedResult res;
    res.flag = dp[target];
    return res;
}

} // namespace advanced
} // namespace algolens
