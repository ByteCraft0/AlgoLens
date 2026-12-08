export function unweightedShortestPath(n, edges, directed = false, source = 0) {
  const dist = Array(n).fill(Infinity);
  if (source < 0 || source >= n) return dist;
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed && u !== v) adj[v].push(u);
  }
  dist[source] = 0;
  const q = [source];
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    for (const v of adj[u]) {
      if (dist[v] === Infinity) {
        dist[v] = dist[u] + 1;
        q.push(v);
      }
    }
  }
  return dist;
}
