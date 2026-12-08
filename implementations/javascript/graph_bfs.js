export function graphBfs(n, edges, directed = false, source = 0) {
  if (n <= 0 || source < 0 || source >= n) return [];
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed && u !== v) adj[v].push(u);
  }
  const visited = Array(n).fill(false);
  visited[source] = true;
  const queue = [source];
  const order = [];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    order.push(u);
    for (const v of adj[u]) {
      if (!visited[v]) {
        visited[v] = true;
        queue.push(v);
      }
    }
  }
  return order;
}
