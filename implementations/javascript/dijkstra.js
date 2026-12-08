export function dijkstraShortestPath(n, edges, directed = false, source = 0) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    if (w < 0) throw new Error('Negative weight not allowed in Dijkstra');
    adj[u].push([v, w]);
    if (!directed && u !== v) adj[v].push([u, w]);
  }
  const dist = Array(n).fill(Infinity);
  const settled = Array(n).fill(false);
  dist[source] = 0;
  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!settled[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    settled[u] = true;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  return dist;
}
