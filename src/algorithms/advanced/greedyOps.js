/**
 * @file greedyOps.js
 * Greedy Algorithm Studio Engines:
 * Activity Selection, Fractional Knapsack, Job Sequencing, Huffman Coding, Jump Game, Minimum Platforms.
 */

import { AdvancedAlgorithmId } from './contracts.js';
import { createAdvancedFrameBuilder } from './frameBuilder.js';

export function runActivitySelection(input = {}) {
  const activities = Array.isArray(input.activities) ? input.activities : [];
  for (const a of activities) {
    if (!Number.isFinite(a.start) || !Number.isFinite(a.finish) || a.finish < a.start) {
      return { valid: false, error: `Invalid activity interval [${a.start}, ${a.finish}].`, frames: [], summary: null };
    }
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.ACTIVITY_SELECTION, 'greedy');
  const sorted = [...activities]
    .map((a, idx) => ({ id: a.id ?? `A${idx + 1}`, start: Number(a.start), finish: Number(a.finish) }))
    .sort((a, b) => a.finish - b.finish || a.start - b.start || String(a.id).localeCompare(String(b.id)));

  const accepted = [];
  const rejected = [];
  let lastFinish = -Infinity;

  fb.pushFrame({
    message: `Sorted ${sorted.length} activities by earliest finish time.`,
    codeLine: 2,
    snapshot: { kind: 'greedy-intervals', sorted, accepted: [], rejected: [], lastFinish: null, current: null },
    metrics: { acceptedCount: 0 },
  });

  for (const act of sorted) {
    if (act.start >= lastFinish) {
      accepted.push(act);
      lastFinish = act.finish;
      fb.pushFrame({
        message: `Accept ${act.id} [${act.start}, ${act.finish}): non-overlapping with finish boundary ${act.start}.`,
        codeLine: 6,
        snapshot: { kind: 'greedy-intervals', sorted, accepted: [...accepted], rejected: [...rejected], lastFinish, current: act },
        metrics: { acceptedCount: accepted.length },
      });
    } else {
      rejected.push(act);
      fb.pushFrame({
        message: `Reject ${act.id} [${act.start}, ${act.finish}): starts before boundary ${lastFinish}.`,
        codeLine: 8,
        snapshot: { kind: 'greedy-intervals', sorted, accepted: [...accepted], rejected: [...rejected], lastFinish, current: act },
        metrics: { acceptedCount: accepted.length },
      });
    }
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.ACTIVITY_SELECTION,
    accepted,
    rejected,
    count: accepted.length,
  };

  fb.pushFrame({
    message: `Activity Selection complete: ${accepted.length} compatible activities selected.`,
    codeLine: 10,
    snapshot: { kind: 'greedy-intervals', sorted, accepted: [...accepted], rejected: [...rejected], lastFinish, current: null },
    metrics: { acceptedCount: accepted.length },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runFractionalKnapsack(input = {}) {
  const capacity = Number(input.capacity ?? 10);
  const items = Array.isArray(input.items) ? input.items : [];
  if (!Number.isFinite(capacity) || capacity < 0) {
    return { valid: false, error: 'Capacity must be nonnegative.', frames: [], summary: null };
  }
  for (const it of items) {
    if (!Number.isFinite(it.weight) || it.weight <= 0 || !Number.isFinite(it.value) || it.value < 0) {
      return { valid: false, error: `Invalid item weight/value for ${it.id}.`, frames: [], summary: null };
    }
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.FRACTIONAL_KNAPSACK, 'greedy');
  // Cross-multiply value_a * weight_b vs value_b * weight_a for exact ratio sorting
  const sorted = [...items]
    .map((it, i) => ({
      id: it.id ?? `I${i + 1}`,
      weight: Number(it.weight),
      value: Number(it.value),
      ratio: Number(it.value) / Number(it.weight),
    }))
    .sort((a, b) => (b.value * a.weight) - (a.value * b.weight) || a.weight - b.weight);

  let rem = capacity;
  let totalValue = 0;
  const selections = [];

  fb.pushFrame({
    message: `Sorted ${sorted.length} items by descending value/weight ratio.`,
    codeLine: 2,
    snapshot: { kind: 'greedy-knapsack', sorted, selections: [], remainingCapacity: rem, totalValue: 0, capacity },
    metrics: { totalValue: 0, remainingCapacity: rem },
  });

  for (const it of sorted) {
    if (rem <= 0) break;
    if (it.weight <= rem) {
      rem -= it.weight;
      totalValue += it.value;
      selections.push({ ...it, fraction: 1, takenWeight: it.weight, takenValue: it.value });
      fb.pushFrame({
        message: `Take 100% of ${it.id} (w=${it.weight}, v=${it.value}). Remaining capacity = ${rem}.`,
        codeLine: 6,
        snapshot: { kind: 'greedy-knapsack', sorted, selections: [...selections], remainingCapacity: rem, totalValue, capacity },
        metrics: { totalValue, remainingCapacity: rem },
      });
    } else {
      const fraction = rem / it.weight;
      const takenValue = it.value * fraction;
      selections.push({ ...it, fraction, takenWeight: rem, takenValue });
      totalValue += takenValue;
      rem = 0;
      fb.pushFrame({
        message: `Take ${(fraction * 100).toFixed(1)}% of ${it.id} (+${takenValue.toFixed(2)} value). Knapsack full.`,
        codeLine: 9,
        snapshot: { kind: 'greedy-knapsack', sorted, selections: [...selections], remainingCapacity: 0, totalValue, capacity },
        metrics: { totalValue, remainingCapacity: 0 },
      });
    }
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.FRACTIONAL_KNAPSACK,
    capacity,
    totalValue: Number(totalValue.toFixed(6)),
    selections,
  };

  fb.pushFrame({
    message: `Fractional Knapsack complete: total value = ${summary.totalValue}.`,
    codeLine: 11,
    snapshot: { kind: 'greedy-knapsack', sorted, selections: [...selections], remainingCapacity: rem, totalValue: summary.totalValue, capacity },
    metrics: { totalValue: summary.totalValue, remainingCapacity: rem },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runJobSequencing(input = {}) {
  const jobs = Array.isArray(input.jobs) ? input.jobs : [];
  for (const j of jobs) {
    if (!Number.isInteger(j.deadline) || j.deadline < 0 || !Number.isFinite(j.profit) || j.profit < 0) {
      return { valid: false, error: `Invalid job deadline/profit for ${j.id}.`, frames: [], summary: null };
    }
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.JOB_SEQUENCING, 'greedy');
  const sorted = [...jobs]
    .map((j, i) => ({ id: j.id ?? `J${i + 1}`, deadline: j.deadline, profit: Number(j.profit) }))
    .sort((a, b) => b.profit - a.profit || b.deadline - a.deadline);

  const maxDeadline = Math.min(jobs.length, sorted.reduce((m, j) => Math.max(m, j.deadline), 0));
  const slots = Array(maxDeadline).fill(null);
  let totalProfit = 0;
  let scheduledCount = 0;

  fb.pushFrame({
    message: `Sorted ${sorted.length} jobs by descending profit across ${maxDeadline} slot(s).`,
    codeLine: 2,
    snapshot: { kind: 'greedy-jobs', sorted, slots: [...slots], totalProfit: 0 },
    metrics: { totalProfit: 0, scheduledCount: 0 },
  });

  for (const job of sorted) {
    let placedSlot = -1;
    for (let s = Math.min(maxDeadline, job.deadline) - 1; s >= 0; s--) {
      if (slots[s] === null) {
        slots[s] = job;
        totalProfit += job.profit;
        scheduledCount++;
        placedSlot = s + 1;
        break;
      }
    }
    fb.pushFrame({
      message: placedSlot > 0
        ? `Schedule ${job.id} (profit=${job.profit}, d=${job.deadline}) in slot ${placedSlot}.`
        : `Reject ${job.id} (profit=${job.profit}, d=${job.deadline}): no free slot.`,
      codeLine: placedSlot > 0 ? 7 : 9,
      snapshot: { kind: 'greedy-jobs', sorted, slots: [...slots], totalProfit, current: job },
      metrics: { totalProfit, scheduledCount },
    });
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.JOB_SEQUENCING,
    slots,
    scheduledCount,
    totalProfit,
  };

  fb.pushFrame({
    message: `Job Sequencing complete: ${scheduledCount} job(s), total profit = ${totalProfit}.`,
    codeLine: 11,
    snapshot: { kind: 'greedy-jobs', sorted, slots: [...slots], totalProfit },
    metrics: { totalProfit, scheduledCount },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runHuffmanCoding(input = {}) {
  const raw = Array.isArray(input.frequencies) ? input.frequencies : [];
  if (raw.length === 0) {
    return { valid: true, error: null, frames: [{ step: 0, algorithmId: AdvancedAlgorithmId.HUFFMAN_CODING, studioMode: 'greedy', message: 'Empty symbol list.', codeLine: 1, snapshot: { kind: 'huffman', codes: {}, queue: [] }, metrics: { weightedPathLength: 0 }, summary: { algorithm: AdvancedAlgorithmId.HUFFMAN_CODING, codes: {}, weightedPathLength: 0 } }], summary: { algorithm: AdvancedAlgorithmId.HUFFMAN_CODING, codes: {}, weightedPathLength: 0 } };
  }

  const agg = new Map();
  for (const item of raw) {
    const sym = String(item.symbol ?? '');
    const freq = Number(item.freq);
    if (!sym || !Number.isFinite(freq) || freq <= 0) {
      return { valid: false, error: 'Each symbol must be non-empty with positive frequency.', frames: [], summary: null };
    }
    agg.set(sym, (agg.get(sym) || 0) + freq);
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.HUFFMAN_CODING, 'greedy');
  let nextId = 1;
  const pq = Array.from(agg.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([symbol, freq]) => ({ id: nextId++, symbol, freq, left: null, right: null }));

  const sortQueue = () => pq.sort((a, b) => a.freq - b.freq || a.id - b.id);
  sortQueue();

  fb.pushFrame({
    message: `Initialized priority queue with ${pq.length} symbol node(s).`,
    codeLine: 2,
    snapshot: { kind: 'huffman', queue: pq.map((n) => ({ symbol: n.symbol, freq: n.freq })), codes: {} },
    metrics: { queueSize: pq.length },
  });

  while (pq.length > 1) {
    sortQueue();
    const left = pq.shift();
    const right = pq.shift();
    const merged = {
      id: nextId++,
      symbol: `${left.symbol}+${right.symbol}`,
      freq: left.freq + right.freq,
      left,
      right,
    };
    pq.push(merged);
    sortQueue();
    fb.pushFrame({
      message: `Merge '${left.symbol}' (${left.freq}) + '${right.symbol}' (${right.freq}) -> ${merged.freq}.`,
      codeLine: 6,
      snapshot: { kind: 'huffman', queue: pq.map((n) => ({ symbol: n.symbol, freq: n.freq })), merged: { left: left.symbol, right: right.symbol, freq: merged.freq }, codes: {} },
      metrics: { queueSize: pq.length },
    });
  }

  const root = pq[0];
  const codes = {};
  let weightedPathLength = 0;

  function assign(node, prefix) {
    if (!node.left && !node.right) {
      const code = prefix || '0';
      codes[node.symbol] = code;
      weightedPathLength += node.freq * code.length;
      return;
    }
    if (node.left) assign(node.left, `${prefix}0`);
    if (node.right) assign(node.right, `${prefix}1`);
  }
  assign(root, '');

  const summary = {
    algorithm: AdvancedAlgorithmId.HUFFMAN_CODING,
    codes,
    weightedPathLength,
  };

  fb.pushFrame({
    message: `Huffman Coding complete. Weighted path length = ${weightedPathLength}.`,
    codeLine: 10,
    snapshot: { kind: 'huffman', queue: [], codes },
    metrics: { weightedPathLength },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runJumpGame(input = {}) {
  const nums = Array.isArray(input.nums) ? input.nums.map(Number) : [2, 3, 1, 1, 4];
  if (nums.some((v) => !Number.isInteger(v) || v < 0)) {
    return { valid: false, error: 'Jump Game requires nonnegative integers.', frames: [], summary: null };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.JUMP_GAME, 'greedy');
  if (nums.length === 0) {
    const summary = { algorithm: AdvancedAlgorithmId.JUMP_GAME, nums, reachable: true, maxReach: 0 };
    fb.pushFrame({ message: 'Empty array is trivially reachable.', codeLine: 1, snapshot: { kind: 'jump-game', nums, index: 0, maxReach: 0 }, metrics: { maxReach: 0 }, summary });
    return { valid: true, error: null, frames: fb.getFrames(), summary };
  }

  let maxReach = 0;
  let reachable = true;

  for (let i = 0; i < nums.length; i++) {
    if (i > maxReach) {
      reachable = false;
      fb.pushFrame({
        message: `Index ${i} exceeds maxReach=${maxReach}. Target unreachable!`,
        codeLine: 4,
        snapshot: { kind: 'jump-game', nums, index: i, maxReach, reachable: false },
        metrics: { maxReach },
      });
      break;
    }
    maxReach = Math.max(maxReach, i + nums[i]);
    fb.pushFrame({
      message: `At index ${i} (jump=${nums[i]}): update maxReach = ${maxReach}.`,
      codeLine: 6,
      snapshot: { kind: 'jump-game', nums, index: i, maxReach, reachable: true },
      metrics: { maxReach },
    });
    if (maxReach >= nums.length - 1) break;
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.JUMP_GAME,
    nums,
    reachable,
    maxReach,
  };

  fb.pushFrame({
    message: reachable ? `Final index ${nums.length - 1} is reachable!` : `Final index ${nums.length - 1} is unreachable.`,
    codeLine: 9,
    snapshot: { kind: 'jump-game', nums, index: nums.length - 1, maxReach, reachable },
    metrics: { maxReach },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runMinimumPlatforms(input = {}) {
  const arrivals = Array.isArray(input.arrivals) ? input.arrivals.map(Number) : [];
  const departures = Array.isArray(input.departures) ? input.departures.map(Number) : [];
  if (arrivals.length !== departures.length) {
    return { valid: false, error: 'Arrivals and departures must have identical lengths.', frames: [], summary: null };
  }
  for (let i = 0; i < arrivals.length; i++) {
    if (!Number.isFinite(arrivals[i]) || !Number.isFinite(departures[i]) || departures[i] < arrivals[i]) {
      return { valid: false, error: `Invalid train schedule at index ${i}.`, frames: [], summary: null };
    }
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.MINIMUM_PLATFORMS, 'greedy');
  const arr = [...arrivals].sort((a, b) => a - b);
  const dep = [...departures].sort((a, b) => a - b);
  let i = 0;
  let j = 0;
  let active = 0;
  let maxPlatforms = 0;

  fb.pushFrame({
    message: `Sorted ${arr.length} arrivals and departures. Equal arrival/departure requires an additional platform.`,
    codeLine: 2,
    snapshot: { kind: 'platforms', arr, dep, i: 0, j: 0, active: 0, maxPlatforms: 0 },
    metrics: { active: 0, maxPlatforms: 0 },
  });

  while (i < arr.length && j < dep.length) {
    if (arr[i] <= dep[j]) {
      active++;
      maxPlatforms = Math.max(maxPlatforms, active);
      fb.pushFrame({
        message: `Arrival at ${arr[i]} (<= dep ${dep[j]}): active platforms = ${active}.`,
        codeLine: 6,
        snapshot: { kind: 'platforms', arr, dep, i, j, active, maxPlatforms },
        metrics: { active, maxPlatforms },
      });
      i++;
    } else {
      active--;
      fb.pushFrame({
        message: `Departure at ${dep[j]}: active platforms = ${active}.`,
        codeLine: 9,
        snapshot: { kind: 'platforms', arr, dep, i, j, active, maxPlatforms },
        metrics: { active, maxPlatforms },
      });
      j++;
    }
  }

  const summary = {
    algorithm: AdvancedAlgorithmId.MINIMUM_PLATFORMS,
    maxPlatforms,
  };

  fb.pushFrame({
    message: `Minimum simultaneous platforms required: ${maxPlatforms}.`,
    codeLine: 11,
    snapshot: { kind: 'platforms', arr, dep, i, j, active, maxPlatforms },
    metrics: { active, maxPlatforms },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}
