export function fractionalKnapsack(capacity, items) {
  const sorted = [...items].sort((a, b) => b[1] * a[0] - a[1] * b[0]);
  let rem = capacity, total = 0;
  for (const [w, v] of sorted) {
    if (rem <= 0) break;
    if (w <= rem) { total += v; rem -= w; }
    else { total += v * (rem / w); rem = 0; }
  }
  return total;
}
