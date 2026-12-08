/**
 * AlgoLens Standalone JavaScript ESM Advanced Algorithms Module (25 Curriculum APIs).
 */

export function fibonacciRecursion(n) {
  if (!Number.isInteger(n) || n < 0 || n > 40) throw new RangeError('n out of recursive bounds');
  if (n <= 1) return n;
  return fibonacciRecursion(n - 1) + fibonacciRecursion(n - 2);
}

export function towerOfHanoi(disks) {
  if (!Number.isInteger(disks) || disks < 1 || disks > 16) throw new RangeError('disks out of bounds');
  const moves = [];
  function solve(n, from, to, aux) {
    if (n === 0) return;
    solve(n - 1, from, aux, to);
    moves.push([from, to]);
    solve(n - 1, aux, to, from);
  }
  solve(disks, 'A', 'C', 'B');
  return moves;
}

export function recursiveSubsets(items) {
  const res = [];
  const cur = [];
  function dfs(idx) {
    if (idx === items.length) { res.push([...cur]); return; }
    cur.push(items[idx]);
    dfs(idx + 1);
    cur.pop();
    dfs(idx + 1);
  }
  dfs(0);
  return res;
}

export function nQueens(n) {
  if (!Number.isInteger(n) || n < 1 || n > 12) return [];
  const queens = Array(n).fill(-1);
  const sols = [];
  const safe = (row, col) => {
    for (let r = 0; r < row; r++) {
      if (queens[r] === col || Math.abs(row - r) === Math.abs(col - queens[r])) return false;
    }
    return true;
  };
  function dfs(row) {
    if (row === n) { sols.push([...queens]); return; }
    for (let col = 0; col < n; col++) {
      if (safe(row, col)) { queens[row] = col; dfs(row + 1); queens[row] = -1; }
    }
  }
  dfs(0);
  return sols;
}

export function sudokuSolver(board) {
  const valid = (r, c, v) => {
    for (let i = 0; i < 9; i++) {
      if (board[r][i] === v || board[i][c] === v) return false;
      if (board[3 * Math.floor(r / 3) + Math.floor(i / 3)][3 * Math.floor(c / 3) + (i % 3)] === v) return false;
    }
    return true;
  };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v !== 0) {
        board[r][c] = 0;
        if (!valid(r, c, v)) { board[r][c] = v; throw new RangeError('Invalid initial clue'); }
        board[r][c] = v;
      }
    }
  }
  function dfs() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;
        for (let v = 1; v <= 9; v++) {
          if (valid(r, c, v)) { board[r][c] = v; if (dfs()) return true; board[r][c] = 0; }
        }
        return false;
      }
    }
    return true;
  }
  return dfs();
}

export function ratInAMaze(maze) {
  if (!maze.length || !maze[0].length) return [];
  const rows = maze.length, cols = maze[0].length;
  const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
  const path = [];
  function dfs(r, c) {
    if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r][c] !== 1 || vis[r][c]) return false;
    vis[r][c] = true;
    path.push([r, c]);
    if (r === rows - 1 && c === cols - 1) return true;
    for (const [dr, dc] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      if (dfs(r + dr, c + dc)) return true;
    }
    path.pop();
    vis[r][c] = false;
    return false;
  }
  return dfs(0, 0) ? path : [];
}

export function permutations(items) {
  const s = [...items].sort((a, b) => a - b);
  const used = Array(s.length).fill(false);
  const cur = [], out = [];
  function dfs() {
    if (cur.length === s.length) { out.push([...cur]); return; }
    for (let i = 0; i < s.length; i++) {
      if (used[i] || (i > 0 && s[i] === s[i - 1] && !used[i - 1])) continue;
      used[i] = true; cur.push(s[i]); dfs(); cur.pop(); used[i] = false;
    }
  }
  dfs();
  return out;
}

export function combinationSum(candidates, target) {
  if (target < 0) throw new RangeError('target must be nonnegative');
  const cands = [...new Set(candidates)].sort((a, b) => a - b);
  if (cands.some((c) => c <= 0)) throw new RangeError('candidates must be positive');
  const out = [], cur = [];
  function dfs(start, rem) {
    if (rem === 0) { out.push([...cur]); return; }
    for (let i = start; i < cands.length; i++) {
      if (cands[i] > rem) break;
      cur.push(cands[i]); dfs(i, rem - cands[i]); cur.pop();
    }
  }
  dfs(0, target);
  return out;
}

export function wordSearch(grid, word) {
  if (!word) return true;
  if (!grid.length || !grid[0].length) return false;
  const rows = grid.length, cols = grid[0].length;
  const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
  function dfs(r, c, idx) {
    if (idx === word.length) return true;
    if (r < 0 || r >= rows || c < 0 || c >= cols || vis[r][c] || grid[r][c] !== word[idx]) return false;
    vis[r][c] = true;
    const ok = dfs(r + 1, c, idx + 1) || dfs(r - 1, c, idx + 1) || dfs(r, c + 1, idx + 1) || dfs(r, c - 1, idx + 1);
    vis[r][c] = false;
    return ok;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (grid[r][c] === word[0] && dfs(r, c, 0)) return true;
  }
  return false;
}

export function activitySelection(activities) {
  for (const [s, f] of activities) if (f < s) throw new RangeError('invalid interval');
  const sorted = [...activities].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const accepted = [];
  let lastFinish = -Infinity;
  for (const [s, f] of sorted) if (s >= lastFinish) { accepted.push([s, f]); lastFinish = f; }
  return accepted;
}

export function fractionalKnapsack(capacity, items) {
  if (capacity < 0) throw new RangeError('negative capacity');
  for (const [w, v] of items) if (w <= 0 || v < 0) throw new RangeError('invalid item');
  const sorted = [...items].sort((a, b) => b[1] * a[0] - a[1] * b[0]);
  let rem = capacity, total = 0;
  for (const [w, v] of sorted) {
    if (rem <= 0) break;
    if (w <= rem) { total += v; rem -= w; }
    else { total += v * (rem / w); rem = 0; }
  }
  return total;
}

export function jobSequencing(jobs) {
  if (!jobs.length) return { totalProfit: 0, count: 0 };
  for (const [d, p] of jobs) if (d < 0 || p < 0) throw new RangeError('invalid job');
  const sorted = [...jobs].sort((a, b) => b[1] - a[1]);
  const maxD = Math.min(jobs.length, Math.max(...sorted.map((j) => j[0])));
  const used = Array(maxD).fill(false);
  let totalProfit = 0, count = 0;
  for (const [d, p] of sorted) {
    for (let s = Math.min(maxD, d) - 1; s >= 0; s--) {
      if (!used[s]) { used[s] = true; totalProfit += p; count++; break; }
    }
  }
  return { totalProfit, count };
}

export function huffmanCoding(freqs) {
  if (freqs.some((f) => f <= 0)) throw new RangeError('frequencies must be positive');
  if (!freqs.length) return 0;
  if (freqs.length === 1) return freqs[0];
  const pq = [...freqs].sort((a, b) => a - b);
  let total = 0;
  while (pq.length > 1) {
    const merged = pq.shift() + pq.shift();
    total += merged;
    pq.push(merged);
    pq.sort((a, b) => a - b);
  }
  return total;
}

export function jumpGame(nums) {
  let maxReach = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] < 0) throw new RangeError('negative jump');
    if (i > maxReach) return false;
    maxReach = Math.max(maxReach, i + nums[i]);
    if (maxReach >= nums.length - 1) return true;
  }
  return true;
}

export function minimumPlatforms(arrivals, departures) {
  if (arrivals.length !== departures.length) throw new RangeError('length mismatch');
  for (let i = 0; i < arrivals.length; i++) if (departures[i] < arrivals[i]) throw new RangeError('departure < arrival');
  const arr = [...arrivals].sort((a, b) => a - b);
  const dep = [...departures].sort((a, b) => a - b);
  let i = 0, j = 0, active = 0, best = 0;
  while (i < arr.length && j < dep.length) {
    if (arr[i] <= dep[j]) { active++; best = Math.max(best, active); i++; }
    else { active--; j++; }
  }
  return best;
}

export function fibonacciDp(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be nonnegative');
  if (n <= 1) return n;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}

export function zeroOneKnapsack(capacity, weights, values) {
  if (capacity < 0 || weights.length !== values.length) throw new RangeError('invalid knapsack input');
  const dp = Array(capacity + 1).fill(0);
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] <= 0 || values[i] < 0) throw new RangeError('invalid item');
    for (let w = capacity; w >= weights[i]; w--) dp[w] = Math.max(dp[w], dp[w - weights[i]] + values[i]);
  }
  return dp[capacity];
}

export function longestCommonSubsequence(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? 1 + dp[i - 1][j - 1] : Math.max(dp[i - 1][j], dp[i][j - 1]);
  }
  return dp[m][n];
}

export function longestIncreasingSubsequence(nums) {
  if (!nums.length) return 0;
  const dp = Array(nums.length).fill(1);
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
  }
  return Math.max(...dp);
}

export function editDistance(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export function coinChangeMinimum(coins, amount) {
  if (amount < 0 || coins.some((c) => c <= 0)) throw new RangeError('invalid coin change input');
  const dp = Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) if (c <= a && dp[a - c] !== Infinity) dp[a] = Math.min(dp[a], dp[a - c] + 1);
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}

export function coinChangeCount(coins, amount) {
  if (amount < 0 || coins.some((c) => c <= 0)) throw new RangeError('invalid coin change input');
  const dp = Array(amount + 1).fill(0);
  dp[0] = 1;
  for (const c of coins) for (let a = c; a <= amount; a++) dp[a] += dp[a - c];
  return dp[amount];
}

export function matrixChainMultiplication(dims) {
  if (dims.length < 2 || dims.some((d) => d <= 0)) throw new RangeError('invalid dimensions');
  const n = dims.length - 1;
  const dp = Array.from({ length: n }, () => Array(n).fill(0));
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i <= n - len; i++) {
      const j = i + len - 1;
      dp[i][j] = Infinity;
      for (let k = i; k < j; k++) dp[i][j] = Math.min(dp[i][j], dp[i][k] + dp[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1]);
    }
  }
  return dp[0][n - 1];
}

export function rodCutting(length, prices) {
  if (length < 0 || prices.length < length || prices.some((p) => p < 0)) throw new RangeError('invalid rod cutting input');
  const dp = Array(length + 1).fill(0);
  for (let len = 1; len <= length; len++) {
    for (let cut = 1; cut <= len; cut++) dp[len] = Math.max(dp[len], prices[cut - 1] + dp[len - cut]);
  }
  return dp[length];
}

export function subsetSum(items, target) {
  if (target < 0 || items.some((v) => v < 0)) throw new RangeError('invalid subset sum input');
  const dp = Array(target + 1).fill(false);
  dp[0] = true;
  for (const v of items) for (let s = target; s >= v; s--) if (dp[s - v]) dp[s] = true;
  return dp[target];
}
