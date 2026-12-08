export function connectedComponents(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const comp = Array(n).fill(-1);
  let count = 0;
  function dfs(u, cid) {
    comp[u] = cid;
    for (const v of adj[u]) {
      if (comp[v] === -1) dfs(v, cid);
    }
  }
  for (let i = 0; i < n; i++) {
    if (comp[i] === -1) dfs(i, count++);
  }
  return { count, comp };
}
