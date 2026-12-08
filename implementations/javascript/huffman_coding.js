export function huffmanWeightedPathLength(freqs) {
  if (freqs.length === 0) return 0;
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
