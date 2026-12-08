export function graphDfs(n, edges, directed = false, source = 0) {
  if (n <= 0 || source < 0 || source >= n) return [];
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed && u !== v) adj[v].push(u);
  }
  const visited = Array(n).fill(false);
  const order = [];
  function dfs(u) {
    visited[u] = true;
    order.push(u);
    for (const v of adj[u]) {
      if (!visited[v]) dfs(v);
    }
  }
  dfs(source);
  return order;
}
