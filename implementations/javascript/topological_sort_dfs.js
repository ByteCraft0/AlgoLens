export function topologicalSortDfs(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const state = Array(n).fill(0);
  const post = [];
  function dfs(u) {
    state[u] = 1;
    for (const v of adj[u]) {
      if (state[v] === 1) return false;
      if (state[v] === 0 && !dfs(v)) return false;
    }
    state[u] = 2;
    post.push(u);
    return true;
  }
  for (let i = 0; i < n; i++) {
    if (state[i] === 0 && !dfs(i)) return [];
  }
  return post.reverse();
}
