export function primMstWeight(n, edges, source = 0) {
  if (n <= 0) return 0;
  const inMst = Array(n).fill(false);
  inMst[source] = true;
  let total = 0;
  for (let iter = 0; iter < n - 1; iter++) {
    let bestW = Infinity;
    let bestV = -1;
    for (const [u, v, w] of edges) {
      if (inMst[u] && !inMst[v] && w < bestW) { bestW = w; bestV = v; }
      else if (inMst[v] && !inMst[u] && w < bestW) { bestW = w; bestV = u; }
    }
    if (bestV === -1) break;
    inMst[bestV] = true;
    total += bestW;
  }
  return total;
}
