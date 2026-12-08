export function jobSequencing(jobs) {
  if (!jobs.length) return { totalProfit: 0, count: 0 };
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
