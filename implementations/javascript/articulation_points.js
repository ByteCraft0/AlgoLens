export function findArticulationPoints(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const disc = Array(n).fill(0);
  const low = Array(n).fill(0);
  const isAp = Array(n).fill(false);
  let timer = 0;
  function dfs(u, parent) {
    disc[u] = low[u] = ++timer;
    let children = 0;
    for (const v of adj[u]) {
      if (v === parent) continue;
      if (!disc[v]) {
        children++;
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);
        if ((parent === -1 && children > 1) || (parent !== -1 && low[v] >= disc[u])) {
          isAp[u] = true;
        }
      } else {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
  }
  for (let i = 0; i < n; i++) if (!disc[i]) dfs(i, -1);
  return isAp.map((flag, i) => (flag ? i : -1)).filter((i) => i !== -1);
}
