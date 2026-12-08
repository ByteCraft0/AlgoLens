export function kosarajuScc(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  const rev = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    rev[v].push(u);
  }
  const vis = Array(n).fill(false);
  const stack = [];
  function dfs1(u) {
    vis[u] = true;
    for (const v of adj[u]) if (!vis[v]) dfs1(v);
    stack.push(u);
  }
  for (let i = 0; i < n; i++) if (!vis[i]) dfs1(i);
  const comp = Array(n).fill(-1);
  let count = 0;
  function dfs2(u, cid) {
    comp[u] = cid;
    for (const v of rev[u]) if (comp[v] === -1) dfs2(v, cid);
  }
  while (stack.length > 0) {
    const u = stack.pop();
    if (comp[u] === -1) dfs2(u, count++);
  }
  return { count, comp };
}
