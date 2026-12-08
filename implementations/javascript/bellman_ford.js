export function bellmanFord(n, edges, directed = false, source = 0) {
  const dist = Array(n).fill(Infinity);
  dist[source] = 0;
  for (let pass = 0; pass < n - 1; pass++) {
    let changed = false;
    for (const [u, v, w] of edges) {
      if (dist[u] !== Infinity && dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        changed = true;
      }
      if (!directed && dist[v] !== Infinity && dist[v] + w < dist[u]) {
        dist[u] = dist[v] + w;
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const [u, v, w] of edges) {
    if (dist[u] !== Infinity && dist[u] + w < dist[v]) return { hasNegativeCycle: true, dist };
    if (!directed && dist[v] !== Infinity && dist[v] + w < dist[u]) return { hasNegativeCycle: true, dist };
  }
  return { hasNegativeCycle: false, dist };
}
