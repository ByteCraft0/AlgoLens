/**
 * @file dynamicProgrammingOps.js
 * Unified Dynamic Programming Studio Engines (All 10 DP Curriculum Entries)
 * with Recurrence Explanations, Dependency Cell Coordinates, Memoization, and Solution Reconstruction.
 */

import { ADVANCED_LIMITS, AdvancedAlgorithmId } from './contracts.js';
import { createAdvancedFrameBuilder } from './frameBuilder.js';
import { isSubsequence } from './invariants.js';

export function runFibonacciDp(input = {}) {
  const n = Number(input.n ?? 6);
  const strategy = input.strategy === 'memoization' ? 'memoization' : 'tabulation';
  if (!Number.isInteger(n) || n < 0 || n > ADVANCED_LIMITS.MAX_FIB_DP) {
    return { valid: false, error: `Fibonacci DP requires integer n in [0, ${ADVANCED_LIMITS.MAX_FIB_DP}].`, frames: [], summary: null };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.FIB_DP, 'dp');
  const dp = Array(n + 1).fill(null);
  let calls = 0;
  let cacheHits = 0;
  let cacheMisses = 0;

  if (strategy === 'memoization') {
    function solve(k) {
      calls++;
      if (dp[k] !== null) {
        cacheHits++;
        fb.pushFrame({
          message: `Cache HIT for fib(${k}) = ${dp[k]}.`,
          codeLine: 3,
          snapshot: {
            kind: 'dp-1d',
            strategy: 'memoization',
            dp: [...dp],
            activeIndex: k,
            dependencies: [],
            formula: 'memo[k] already computed -> O(1) lookup',
            cacheHits,
            cacheMisses,
          },
          metrics: { calls, cacheHits, cacheMisses },
        });
        return dp[k];
      }
      cacheMisses++;
      if (k <= 1) {
        dp[k] = k;
        fb.pushFrame({
          message: `Base case: memo[${k}] = ${k}.`,
          codeLine: 5,
          snapshot: {
            kind: 'dp-1d',
            strategy: 'memoization',
            dp: [...dp],
            activeIndex: k,
            dependencies: [],
            formula: `dp[${k}] = ${k}`,
            cacheHits,
            cacheMisses,
          },
          metrics: { calls, cacheHits, cacheMisses },
        });
        return k;
      }
      const a = solve(k - 1);
      const b = solve(k - 2);
      dp[k] = a + b;
      fb.pushFrame({
        message: `Compute memo[${k}] = memo[${k - 1}] (${a}) + memo[${k - 2}] (${b}) = ${dp[k]}.`,
        codeLine: 7,
        snapshot: {
          kind: 'dp-1d',
          strategy: 'memoization',
          dp: [...dp],
          activeIndex: k,
          dependencies: [k - 1, k - 2],
          formula: `dp[${k}] = dp[${k - 1}] + dp[${k - 2}] = ${a} + ${b} = ${dp[k]}`,
          cacheHits,
          cacheMisses,
        },
        metrics: { calls, cacheHits, cacheMisses },
      });
      return dp[k];
    }
    solve(n);
  } else {
    dp[0] = 0;
    if (n >= 1) dp[1] = 1;
    fb.pushFrame({
      message: `Initialize base cases: dp[0] = 0${n >= 1 ? ', dp[1] = 1' : ''}.`,
      codeLine: 2,
      snapshot: { kind: 'dp-1d', strategy: 'tabulation', dp: [...dp], activeIndex: 0, dependencies: [], formula: 'dp[0]=0, dp[1]=1' },
      metrics: { calls: n >= 1 ? 2 : 1 },
    });
    for (let i = 2; i <= n; i++) {
      calls++;
      dp[i] = dp[i - 1] + dp[i - 2];
      fb.pushFrame({
        message: `dp[${i}] = dp[${i - 1}] (${dp[i - 1]}) + dp[${i - 2}] (${dp[i - 2]}) = ${dp[i]}.`,
        codeLine: 5,
        snapshot: {
          kind: 'dp-1d',
          strategy: 'tabulation',
          dp: [...dp],
          activeIndex: i,
          dependencies: [i - 1, i - 2],
          formula: `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${dp[i]}`,
        },
        metrics: { calls },
      });
    }
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.FIB_DP,
    strategy,
    n,
    result: dp[n],
    dp,
    calls,
    cacheHits,
    cacheMisses,
  };

  fb.pushFrame({
    message: `Fibonacci DP (${strategy}) complete: F(${n}) = ${dp[n]}.`,
    codeLine: 9,
    snapshot: { kind: 'dp-1d', strategy, dp: [...dp], activeIndex: n, dependencies: [], formula: `F(${n}) = ${dp[n]}` },
    metrics: { calls, cacheHits, cacheMisses },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runZeroOneKnapsack(input = {}) {
  const capacity = Number(input.capacity ?? 7);
  const items = Array.isArray(input.items) ? input.items : [];
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > ADVANCED_LIMITS.MAX_DP_CAPACITY) {
    return { valid: false, error: `Capacity must be integer in [0, ${ADVANCED_LIMITS.MAX_DP_CAPACITY}].`, frames: [], summary: null };
  }
  for (const it of items) {
    if (!Number.isInteger(it.weight) || it.weight <= 0 || !Number.isInteger(it.value) || it.value < 0) {
      return { valid: false, error: 'Items require positive integer weight and nonnegative integer value.', frames: [], summary: null };
    }
  }

  const n = items.length;
  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.ZERO_ONE_KNAPSACK, 'dp');
  const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const { id, weight: wt, value: val } = items[i - 1];
    for (let w = 0; w <= capacity; w++) {
      const excludeVal = dp[i - 1][w];
      const includeVal = wt <= w ? val + dp[i - 1][w - wt] : -1;
      dp[i][w] = includeVal > excludeVal ? includeVal : excludeVal;
      const deps = wt <= w ? [[i - 1, w], [i - 1, w - wt]] : [[i - 1, w]];

      if (w === capacity || includeVal > excludeVal) {
        fb.pushFrame({
          message: includeVal > excludeVal
            ? `Item ${id ?? i} (w=${wt}, v=${val}) at cap ${w}: include (${includeVal}) > exclude (${excludeVal}).`
            : `Item ${id ?? i} at cap ${w}: exclude (${excludeVal}).`,
          codeLine: 6,
          snapshot: {
            kind: 'dp-2d',
            dp: dp.map((r) => [...r]),
            rowLabels: ['∅', ...items.map((it, idx) => `${it.id ?? `I${idx + 1}`}(w=${it.weight},v=${it.value})`)],
            colLabels: Array.from({ length: capacity + 1 }, (_, c) => String(c)),
            activeCell: [i, w],
            dependencies: deps,
            formula: wt <= w
              ? `dp[${i}][${w}] = max(${excludeVal}, ${val} + dp[${i - 1}][${w - wt}]) = ${dp[i][w]}`
              : `dp[${i}][${w}] = dp[${i - 1}][${w}] = ${excludeVal}`,
          },
          metrics: { optimalValue: dp[i][w] },
        });
      }
    }
  }

  // Reconstruct selected items
  const selected = [];
  const reconPath = [];
  let remW = capacity;
  for (let i = n; i >= 1; i--) {
    reconPath.push([i, remW]);
    if (dp[i][remW] !== dp[i - 1][remW]) {
      const item = items[i - 1];
      selected.push({ ...item, index: i - 1 });
      remW -= item.weight;
    }
  }
  selected.reverse();
  const totalWeight = selected.reduce((s, it) => s + it.weight, 0);

  const summary = {
    algorithm: AdvancedAlgorithmId.ZERO_ONE_KNAPSACK,
    capacity,
    maxValue: dp[n][capacity],
    totalWeight,
    selectedItems: selected,
  };

  fb.pushFrame({
    message: `0/1 Knapsack complete: max value = ${dp[n][capacity]}, weight = ${totalWeight}/${capacity}, items = [${selected.map((s) => s.id ?? s.index).join(', ')}].`,
    codeLine: 11,
    snapshot: {
      kind: 'dp-2d',
      dp: dp.map((r) => [...r]),
      rowLabels: ['∅', ...items.map((it, idx) => `${it.id ?? `I${idx + 1}`}(w=${it.weight},v=${it.value})`)],
      colLabels: Array.from({ length: capacity + 1 }, (_, c) => String(c)),
      activeCell: [n, capacity],
      dependencies: [],
      reconstructionPath: reconPath,
      reconstruction: selected.map((s) => `${s.id ?? `I${s.index + 1}`}(w=${s.weight},v=${s.value})`),
      formula: `Optimal = ${dp[n][capacity]}`,
    },
    metrics: { optimalValue: dp[n][capacity], totalWeight },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runLcs(input = {}) {
  const strA = String(input.strA ?? 'ABCBDAB');
  const strB = String(input.strB ?? 'BDCABA');
  if (strA.length > ADVANCED_LIMITS.MAX_STRING_LEN || strB.length > ADVANCED_LIMITS.MAX_STRING_LEN) {
    return { valid: false, error: `Strings must be at most ${ADVANCED_LIMITS.MAX_STRING_LEN} characters.`, frames: [], summary: null };
  }

  const m = strA.length;
  const n = strB.length;
  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.LCS, 'dp');
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const match = strA[i - 1] === strB[j - 1];
      dp[i][j] = match ? 1 + dp[i - 1][j - 1] : Math.max(dp[i - 1][j], dp[i][j - 1]);
      if (match || (i === m && j === n)) {
        fb.pushFrame({
          message: match
            ? `Match '${strA[i - 1]}' at (${i}, ${j}): dp[${i}][${j}] = 1 + dp[${i - 1}][${j - 1}] = ${dp[i][j]}.`
            : `dp[${i}][${j}] = max(dp[${i - 1}][${j}], dp[${i}][${j - 1}]) = ${dp[i][j]}.`,
          codeLine: match ? 5 : 7,
          snapshot: {
            kind: 'dp-2d',
            dp: dp.map((r) => [...r]),
            rowLabels: ['∅', ...strA.split('')],
            colLabels: ['∅', ...strB.split('')],
            activeCell: [i, j],
            dependencies: match ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]],
            formula: match ? `1 + dp[${i - 1}][${j - 1}] = ${dp[i][j]}` : `max(${dp[i - 1][j]}, ${dp[i][j - 1]}) = ${dp[i][j]}`,
          },
          metrics: { length: dp[i][j] },
        });
      }
    }
  }

  // Reconstruct subsequence
  let r = m;
  let c = n;
  const chars = [];
  const reconPath = [];
  while (r > 0 && c > 0) {
    reconPath.push([r, c]);
    if (strA[r - 1] === strB[c - 1]) {
      chars.push(strA[r - 1]);
      r--;
      c--;
    } else if (dp[r - 1][c] >= dp[r][c - 1]) {
      r--;
    } else {
      c--;
    }
  }
  const subsequence = chars.reverse().join('');
  const invariantValid = isSubsequence(subsequence, strA) && isSubsequence(subsequence, strB) && subsequence.length === dp[m][n];

  const summary = {
    algorithm: AdvancedAlgorithmId.LCS,
    strA,
    strB,
    length: dp[m][n],
    subsequence,
    invariantValid,
  };

  fb.pushFrame({
    message: `LCS complete: length = ${dp[m][n]}, subsequence = "${subsequence}".`,
    codeLine: 11,
    snapshot: {
      kind: 'dp-2d',
      dp: dp.map((row) => [...row]),
      rowLabels: ['∅', ...strA.split('')],
      colLabels: ['∅', ...strB.split('')],
      activeCell: [m, n],
      dependencies: [],
      reconstructionPath: reconPath,
      reconstruction: subsequence ? subsequence.split('') : ['(empty)'],
      formula: `LCS("${strA}", "${strB}") = "${subsequence}" (len ${dp[m][n]})`,
    },
    metrics: { length: dp[m][n] },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runLis(input = {}) {
  const nums = Array.isArray(input.nums) ? input.nums.map(Number) : [10, 9, 2, 5, 3, 7, 101, 18];
  if (nums.some((v) => !Number.isFinite(v))) {
    return { valid: false, error: 'All array elements must be finite numbers.', frames: [], summary: null };
  }
  const n = nums.length;
  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.LIS, 'dp');
  if (n === 0) {
    const summary = { algorithm: AdvancedAlgorithmId.LIS, nums, length: 0, subsequence: [] };
    fb.pushFrame({ message: 'Empty array has LIS length 0.', codeLine: 1, snapshot: { kind: 'dp-1d', dp: [], activeIndex: 0, dependencies: [] }, metrics: { length: 0 }, summary });
    return { valid: true, error: null, frames: fb.getFrames(), summary };
  }

  const dp = Array(n).fill(1);
  const parent = Array(n).fill(-1);
  let bestLen = 1;
  let bestEnd = 0;

  for (let i = 1; i < n; i++) {
    const deps = [];
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1;
        parent[i] = j;
        deps.push(j);
      }
    }
    if (dp[i] > bestLen) {
      bestLen = dp[i];
      bestEnd = i;
    }
    fb.pushFrame({
      message: `At index ${i} (val=${nums[i]}): dp[${i}] = ${dp[i]}${parent[i] >= 0 ? ` via index ${parent[i]} (${nums[parent[i]]})` : ''}.`,
      codeLine: 6,
      snapshot: {
        kind: 'dp-1d',
        dp: [...dp],
        labels: nums.map((v) => String(v)),
        activeIndex: i,
        dependencies: deps,
        formula: `dp[${i}] = ${dp[i]}`,
      },
      metrics: { bestLen },
    });
  }

  const subsequence = [];
  const indices = [];
  for (let cur = bestEnd; cur !== -1; cur = parent[cur]) {
    subsequence.push(nums[cur]);
    indices.push(cur);
  }
  subsequence.reverse();
  indices.reverse();

  const summary = {
    algorithm: AdvancedAlgorithmId.LIS,
    nums,
    length: bestLen,
    subsequence,
    indices,
  };

  fb.pushFrame({
    message: `LIS complete: length = ${bestLen}, sequence = [${subsequence.join(', ')}].`,
    codeLine: 10,
    snapshot: {
      kind: 'dp-1d',
      dp: [...dp],
      labels: nums.map((v) => String(v)),
      activeIndex: bestEnd,
      dependencies: [],
      reconstruction: subsequence.map(String),
      formula: `LIS = [${subsequence.join(', ')}] (len ${bestLen})`,
    },
    metrics: { bestLen },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runEditDistance(input = {}) {
  const strA = String(input.strA ?? 'HORSE');
  const strB = String(input.strB ?? 'ROS');
  if (strA.length > ADVANCED_LIMITS.MAX_STRING_LEN || strB.length > ADVANCED_LIMITS.MAX_STRING_LEN) {
    return { valid: false, error: `Strings must be at most ${ADVANCED_LIMITS.MAX_STRING_LEN} characters.`, frames: [], summary: null };
  }

  const m = strA.length;
  const n = strB.length;
  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.EDIT_DISTANCE, 'dp');
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const same = strA[i - 1] === strB[j - 1];
      if (same) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
      if (i === j || (i === m && j === n) || same) {
        fb.pushFrame({
          message: same
            ? `'${strA[i - 1]}' == '${strB[j - 1]}': copy dp[${i - 1}][${j - 1}] = ${dp[i][j]}.`
            : `dp[${i}][${j}] = 1 + min(del=${dp[i - 1][j]}, ins=${dp[i][j - 1]}, rep=${dp[i - 1][j - 1]}) = ${dp[i][j]}.`,
          codeLine: same ? 4 : 6,
          snapshot: {
            kind: 'dp-2d',
            dp: dp.map((r) => [...r]),
            rowLabels: ['∅', ...strA.split('')],
            colLabels: ['∅', ...strB.split('')],
            activeCell: [i, j],
            dependencies: same ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1], [i - 1, j - 1]],
            formula: same ? `dp[${i}][${j}] = dp[${i - 1}][${j - 1}]` : `1 + min(${dp[i - 1][j]}, ${dp[i][j - 1]}, ${dp[i - 1][j - 1]}) = ${dp[i][j]}`,
          },
          metrics: { distance: dp[i][j] },
        });
      }
    }
  }

  // Reconstruct edit operations
  let r = m;
  let c = n;
  const ops = [];
  const reconPath = [];
  while (r > 0 || c > 0) {
    reconPath.push([r, c]);
    if (r > 0 && c > 0 && strA[r - 1] === strB[c - 1]) {
      ops.push(`keep '${strA[r - 1]}'`);
      r--;
      c--;
    } else if (r > 0 && c > 0 && dp[r][c] === 1 + dp[r - 1][c - 1]) {
      ops.push(`replace '${strA[r - 1]}'->'${strB[c - 1]}'`);
      r--;
      c--;
    } else if (r > 0 && dp[r][c] === 1 + dp[r - 1][c]) {
      ops.push(`delete '${strA[r - 1]}'`);
      r--;
    } else {
      ops.push(`insert '${strB[c - 1]}'`);
      c--;
    }
  }
  ops.reverse();

  const summary = {
    algorithm: AdvancedAlgorithmId.EDIT_DISTANCE,
    strA,
    strB,
    distance: dp[m][n],
    operations: ops,
  };

  fb.pushFrame({
    message: `Edit Distance complete: ${dp[m][n]} operation(s).`,
    codeLine: 10,
    snapshot: {
      kind: 'dp-2d',
      dp: dp.map((row) => [...row]),
      rowLabels: ['∅', ...strA.split('')],
      colLabels: ['∅', ...strB.split('')],
      activeCell: [m, n],
      dependencies: [],
      reconstructionPath: reconPath,
      reconstruction: ops,
      formula: `EditDistance("${strA}", "${strB}") = ${dp[m][n]}`,
    },
    metrics: { distance: dp[m][n] },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runCoinChangeMin(input = {}) {
  const rawCoins = Array.isArray(input.coins) ? input.coins.map(Number) : [1, 2, 5];
  const amount = Number(input.amount ?? 11);
  if (!Number.isInteger(amount) || amount < 0 || amount > ADVANCED_LIMITS.MAX_DP_CAPACITY) {
    return { valid: false, error: `Amount must be integer in [0, ${ADVANCED_LIMITS.MAX_DP_CAPACITY}].`, frames: [], summary: null };
  }
  if (rawCoins.some((c) => !Number.isInteger(c) || c <= 0)) {
    return { valid: false, error: 'All coin denominations must be positive integers.', frames: [], summary: null };
  }
  const coins = Array.from(new Set(rawCoins)).sort((a, b) => a - b);

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.COIN_CHANGE_MIN, 'dp');
  const INF = ADVANCED_LIMITS.INT32_MAX;
  const dp = Array(amount + 1).fill(INF);
  const choice = Array(amount + 1).fill(-1);
  dp[0] = 0;

  for (let a = 1; a <= amount; a++) {
    const deps = [];
    for (const coin of coins) {
      if (coin <= a && dp[a - coin] !== INF && dp[a - coin] + 1 < dp[a]) {
        dp[a] = dp[a - coin] + 1;
        choice[a] = coin;
        deps.push(a - coin);
      }
    }
    fb.pushFrame({
      message: dp[a] === INF
        ? `Amount ${a}: unreachable.`
        : `Amount ${a}: min coins = ${dp[a]} (last coin ${choice[a]}).`,
      codeLine: 6,
      snapshot: {
        kind: 'dp-1d',
        dp: dp.map((v) => (v === INF ? '∞' : v)),
        activeIndex: a,
        dependencies: deps,
        formula: dp[a] === INF ? `dp[${a}] = ∞` : `dp[${a}] = 1 + dp[${a - choice[a]}] = ${dp[a]}`,
      },
      metrics: { minCoins: dp[a] === INF ? -1 : dp[a] },
    });
  }

  const reachable = dp[amount] !== INF;
  const selectedCoins = [];
  if (reachable) {
    let cur = amount;
    while (cur > 0 && choice[cur] > 0) {
      selectedCoins.push(choice[cur]);
      cur -= choice[cur];
    }
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.COIN_CHANGE_MIN,
    coins,
    amount,
    minCoins: reachable ? dp[amount] : -1,
    reachable,
    selectedCoins,
  };

  fb.pushFrame({
    message: reachable
      ? `Minimum coins for ${amount}: ${dp[amount]} -> [${selectedCoins.join(', ')}].`
      : `Amount ${amount} cannot be formed with [${coins.join(', ')}].`,
    codeLine: 10,
    snapshot: {
      kind: 'dp-1d',
      dp: dp.map((v) => (v === INF ? '∞' : v)),
      activeIndex: amount,
      dependencies: [],
      reconstruction: reachable ? selectedCoins.map(String) : ['Unreachable'],
      formula: reachable ? `MinCoins(${amount}) = ${dp[amount]}` : 'Unreachable (-1)',
    },
    metrics: { minCoins: summary.minCoins },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runCoinChangeCount(input = {}) {
  const rawCoins = Array.isArray(input.coins) ? input.coins.map(Number) : [1, 2, 5];
  const amount = Number(input.amount ?? 5);
  if (!Number.isInteger(amount) || amount < 0 || amount > ADVANCED_LIMITS.MAX_DP_CAPACITY) {
    return { valid: false, error: `Amount must be integer in [0, ${ADVANCED_LIMITS.MAX_DP_CAPACITY}].`, frames: [], summary: null };
  }
  if (rawCoins.some((c) => !Number.isInteger(c) || c <= 0)) {
    return { valid: false, error: 'All coin denominations must be positive integers.', frames: [], summary: null };
  }
  const coins = Array.from(new Set(rawCoins)).sort((a, b) => a - b);

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.COIN_CHANGE_COUNT, 'dp');
  const dp = Array(amount + 1).fill(0);
  dp[0] = 1;

  for (const coin of coins) {
    for (let a = coin; a <= amount; a++) {
      const nextVal = dp[a] + dp[a - coin];
      if (!Number.isSafeInteger(nextVal)) {
        return { valid: false, error: 'Combination count exceeded safe integer range.', frames: [], summary: null };
      }
      dp[a] = nextVal;
      if (a === amount || dp[a - coin] > 0) {
        fb.pushFrame({
          message: `Using coin ${coin}, amount ${a}: dp[${a}] += dp[${a - coin}] -> ${dp[a]}.`,
          codeLine: 6,
          snapshot: {
            kind: 'dp-1d',
            dp: [...dp],
            activeIndex: a,
            dependencies: [a - coin],
            formula: `dp[${a}] += dp[${a - coin}] = ${dp[a]}`,
          },
          metrics: { ways: dp[amount] },
        });
      }
    }
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.COIN_CHANGE_COUNT,
    coins,
    amount,
    ways: dp[amount],
  };

  fb.pushFrame({
    message: `Coin Change Count Ways complete: ${dp[amount]} unique combination(s) for amount ${amount}.`,
    codeLine: 9,
    snapshot: { kind: 'dp-1d', dp: [...dp], activeIndex: amount, dependencies: [], formula: `Ways(${amount}) = ${dp[amount]}` },
    metrics: { ways: dp[amount] },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runMatrixChainMultiplication(input = {}) {
  const dims = Array.isArray(input.dims) ? input.dims.map(Number) : [10, 30, 5, 60];
  if (dims.length < 2 || dims.length > ADVANCED_LIMITS.MAX_MATRIX_CHAIN + 1 || dims.some((d) => !Number.isInteger(d) || d <= 0)) {
    return { valid: false, error: `Dimensions must contain 2..${ADVANCED_LIMITS.MAX_MATRIX_CHAIN + 1} positive integers.`, frames: [], summary: null };
  }

  const n = dims.length - 1;
  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.MATRIX_CHAIN, 'dp');
  const dp = Array.from({ length: n }, () => Array(n).fill(0));
  const split = Array.from({ length: n }, () => Array(n).fill(-1));

  for (let len = 2; len <= n; len++) {
    for (let i = 0; i <= n - len; i++) {
      const j = i + len - 1;
      dp[i][j] = Infinity;
      for (let k = i; k < j; k++) {
        const cost = dp[i][k] + dp[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1];
        if (!Number.isSafeInteger(cost)) {
          return { valid: false, error: 'Matrix chain cost exceeded safe integer limit.', frames: [], summary: null };
        }
        if (cost < dp[i][j]) {
          dp[i][j] = cost;
          split[i][j] = k;
        }
      }
      const kBest = split[i][j];
      fb.pushFrame({
        message: `Interval [${i}, ${j}] (len=${len}): best split k=${kBest}, cost=${dp[i][j]}.`,
        codeLine: 7,
        snapshot: {
          kind: 'dp-2d',
          dp: dp.map((r) => r.map((v) => (v === Infinity ? '∞' : v))),
          rowLabels: Array.from({ length: n }, (_, idx) => `M${idx + 1}`),
          colLabels: Array.from({ length: n }, (_, idx) => `M${idx + 1}`),
          activeCell: [i, j],
          dependencies: [[i, kBest], [kBest + 1, j]],
          formula: `dp[${i}][${j}] = dp[${i}][${kBest}] + dp[${kBest + 1}][${j}] + ${dims[i]}*${dims[kBest + 1]}*${dims[j + 1]} = ${dp[i][j]}`,
        },
        metrics: { minCost: dp[0][n - 1] },
      });
    }
  }

  function buildParen(i, j) {
    if (i === j) return `M${i + 1}`;
    const k = split[i][j];
    return `(${buildParen(i, k)} × ${buildParen(k + 1, j)})`;
  }
  const parenthesization = buildParen(0, n - 1);

  const summary = {
    algorithm: AdvancedAlgorithmId.MATRIX_CHAIN,
    dims,
    minCost: dp[0][n - 1],
    parenthesization,
  };

  fb.pushFrame({
    message: `Matrix Chain complete: min cost = ${dp[0][n - 1]}, order = ${parenthesization}.`,
    codeLine: 11,
    snapshot: {
      kind: 'dp-2d',
      dp: dp.map((r) => [...r]),
      rowLabels: Array.from({ length: n }, (_, idx) => `M${idx + 1}`),
      colLabels: Array.from({ length: n }, (_, idx) => `M${idx + 1}`),
      activeCell: [0, n - 1],
      dependencies: [],
      reconstruction: [parenthesization],
      formula: `MinCost = ${dp[0][n - 1]}`,
    },
    metrics: { minCost: dp[0][n - 1] },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runRodCutting(input = {}) {
  const length = Number(input.length ?? 4);
  const prices = Array.isArray(input.prices) ? input.prices.map(Number) : [1, 5, 8, 9];
  if (!Number.isInteger(length) || length < 0 || length > ADVANCED_LIMITS.MAX_DP_CAPACITY || prices.length < length) {
    return { valid: false, error: `Rod length must be in [0, ${ADVANCED_LIMITS.MAX_DP_CAPACITY}] with prices.length >= length.`, frames: [], summary: null };
  }
  if (prices.some((p) => !Number.isInteger(p) || p < 0)) {
    return { valid: false, error: 'All rod prices must be nonnegative integers.', frames: [], summary: null };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.ROD_CUTTING, 'dp');
  const dp = Array(length + 1).fill(0);
  const firstCut = Array(length + 1).fill(0);

  for (let len = 1; len <= length; len++) {
    let best = -1;
    let bestCut = 1;
    for (let cut = 1; cut <= len; cut++) {
      const cand = prices[cut - 1] + dp[len - cut];
      if (cand > best) {
        best = cand;
        bestCut = cut;
      }
    }
    dp[len] = best;
    firstCut[len] = bestCut;
    fb.pushFrame({
      message: `Length ${len}: best cut=${bestCut} (price ${prices[bestCut - 1]}) + dp[${len - bestCut}] = ${best}.`,
      codeLine: 6,
      snapshot: {
        kind: 'dp-1d',
        dp: [...dp],
        activeIndex: len,
        dependencies: [len - bestCut],
        formula: `dp[${len}] = price[${bestCut}] + dp[${len - bestCut}] = ${best}`,
      },
      metrics: { maxRevenue: dp[len] },
    });
  }

  const cuts = [];
  let rem = length;
  while (rem > 0) {
    cuts.push(firstCut[rem]);
    rem -= firstCut[rem];
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.ROD_CUTTING,
    length,
    maxRevenue: dp[length],
    cuts,
  };

  fb.pushFrame({
    message: `Rod Cutting complete: max revenue = ${dp[length]}, cuts = [${cuts.join(', ')}].`,
    codeLine: 10,
    snapshot: {
      kind: 'dp-1d',
      dp: [...dp],
      activeIndex: length,
      dependencies: [],
      reconstruction: cuts.map((c) => `len=${c}`),
      formula: `MaxRevenue(${length}) = ${dp[length]}`,
    },
    metrics: { maxRevenue: dp[length] },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runSubsetSum(input = {}) {
  const items = Array.isArray(input.items) ? input.items.map(Number) : [3, 34, 4, 12, 5, 2];
  const target = Number(input.target ?? 9);
  if (!Number.isInteger(target) || target < 0 || target > ADVANCED_LIMITS.MAX_DP_CAPACITY) {
    return { valid: false, error: `Target must be integer in [0, ${ADVANCED_LIMITS.MAX_DP_CAPACITY}].`, frames: [], summary: null };
  }
  if (items.some((v) => !Number.isInteger(v) || v < 0)) {
    return { valid: false, error: 'Subset Sum requires nonnegative integer items.', frames: [], summary: null };
  }

  const n = items.length;
  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.SUBSET_SUM, 'dp');
  const dp = Array.from({ length: n + 1 }, () => Array(target + 1).fill(false));
  for (let i = 0; i <= n; i++) dp[i][0] = true;

  for (let i = 1; i <= n; i++) {
    const val = items[i - 1];
    for (let s = 0; s <= target; s++) {
      dp[i][s] = dp[i - 1][s] || (val <= s && dp[i - 1][s - val]);
      if (s === target || (val <= s && dp[i][s] && !dp[i - 1][s])) {
        fb.pushFrame({
          message: `Item ${val} for sum ${s}: ${dp[i][s] ? 'REACHABLE' : 'unreachable'}.`,
          codeLine: 6,
          snapshot: {
            kind: 'dp-2d',
            dp: dp.map((row) => row.map((b) => (b ? 'T' : 'F'))),
            rowLabels: ['∅', ...items.map((v) => String(v))],
            colLabels: Array.from({ length: target + 1 }, (_, t) => String(t)),
            activeCell: [i, s],
            dependencies: val <= s ? [[i - 1, s], [i - 1, s - val]] : [[i - 1, s]],
            formula: `dp[${i}][${s}] = ${dp[i][s]}`,
          },
          metrics: { possible: dp[n][target] ? 1 : 0 },
        });
      }
    }
  }

  const subset = [];
  const indices = [];
  const reconPath = [];
  if (dp[n][target]) {
    let s = target;
    for (let i = n; i >= 1 && s > 0; i--) {
      reconPath.push([i, s]);
      if (!dp[i - 1][s]) {
        subset.push(items[i - 1]);
        indices.push(i - 1);
        s -= items[i - 1];
      }
    }
    subset.reverse();
    indices.reverse();
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.SUBSET_SUM,
    items,
    target,
    possible: dp[n][target],
    subset,
    indices,
  };

  fb.pushFrame({
    message: dp[n][target]
      ? `Subset Sum ${target} is POSSIBLE: [${subset.join(', ')}].`
      : `Subset Sum ${target} is NOT possible.`,
    codeLine: 10,
    snapshot: {
      kind: 'dp-2d',
      dp: dp.map((row) => row.map((b) => (b ? 'T' : 'F'))),
      rowLabels: ['∅', ...items.map((v) => String(v))],
      colLabels: Array.from({ length: target + 1 }, (_, t) => String(t)),
      activeCell: [n, target],
      dependencies: [],
      reconstructionPath: reconPath,
      reconstruction: dp[n][target] ? subset.map(String) : ['None'],
      formula: `SubsetSum(${target}) = ${dp[n][target]}`,
    },
    metrics: { possible: dp[n][target] ? 1 : 0 },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}
