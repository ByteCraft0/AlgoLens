export function dagShortestPath(n, edges, source = 0) {
  const adj = Array.from({ length: n }, () => []);
  const indeg = Array(n).fill(0);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    indeg[v]++;
  }
  const q = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) q.push(i);
  const topo = [];
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    topo.push(u);
    for (const [v] of adj[u]) {
      if (--indeg[v] === 0) q.push(v);
    }
  }
  if (topo.length !== n) return [];
  const dist = Array(n).fill(Infinity);
  dist[source] = 0;
  for (const u of topo) {
    if (dist[u] === Infinity) continue;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  return dist;
}
