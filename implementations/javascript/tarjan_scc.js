export function tarjanScc(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const disc = Array(n).fill(0);
  const low = Array(n).fill(0);
  const onStack = Array(n).fill(false);
  const stack = [];
  const comp = Array(n).fill(-1);
  let timer = 0;
  let count = 0;
  function dfs(u) {
    disc[u] = low[u] = ++timer;
    stack.push(u);
    onStack[u] = true;
    for (const v of adj[u]) {
      if (!disc[v]) {
        dfs(v);
        low[u] = Math.min(low[u], low[v]);
      } else if (onStack[v]) {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
    if (low[u] === disc[u]) {
      while (stack.length > 0) {
        const w = stack.pop();
        onStack[w] = false;
        comp[w] = count;
        if (w === u) break;
      }
      count++;
    }
  }
  for (let i = 0; i < n; i++) if (!disc[i]) dfs(i);
  return { count, comp };
}
