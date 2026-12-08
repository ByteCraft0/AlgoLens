/**
 * AlgoLens Standalone JavaScript ESM Graph Algorithms Module (20 Curriculum APIs).
 */

function validateEdges(n, edges) {
  if (!Number.isInteger(n) || n <= 0) {
    throw new RangeError('n must be a positive integer');
  }
  for (const e of edges) {
    if (e[0] < 0 || e[0] >= n || e[1] < 0 || e[1] >= n) {
      throw new RangeError('Edge endpoint out of range');
    }
  }
}

export function graphBfs(n, edges, directed = false, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed && u !== v) adj[v].push(u);
  }
  for (const row of adj) row.sort((a, b) => a - b);
  const vis = Array(n).fill(false);
  vis[source] = true;
  const q = [source];
  const order = [];
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    order.push(u);
    for (const v of adj[u]) {
      if (!vis[v]) {
        vis[v] = true;
        q.push(v);
      }
    }
  }
  return order;
}

export function graphDfs(n, edges, directed = false, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed && u !== v) adj[v].push(u);
  }
  for (const row of adj) row.sort((a, b) => a - b);
  const vis = Array(n).fill(false);
  const order = [];
  function dfs(u) {
    vis[u] = true;
    order.push(u);
    for (const v of adj[u]) if (!vis[v]) dfs(v);
  }
  dfs(source);
  return order;
}

export function connectedComponents(n, edges) {
  validateEdges(n, edges);
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const comp = Array(n).fill(-1);
  let count = 0;
  function dfs(u, cid) {
    comp[u] = cid;
    for (const v of adj[u]) if (comp[v] === -1) dfs(v, cid);
  }
  for (let i = 0; i < n; i++) if (comp[i] === -1) dfs(i, count++);
  return { count, comp };
}

export function bipartiteGraphChecking(n, edges) {
  validateEdges(n, edges);
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const color = Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (color[s] !== -1) continue;
    color[s] = 0;
    const q = [s];
    for (let head = 0; head < q.length; head++) {
      const u = q[head];
      for (const v of adj[u]) {
        if (color[v] === -1) {
          color[v] = 1 - color[u];
          q.push(v);
        } else if (color[v] === color[u]) {
          return { isBipartite: false, color };
        }
      }
    }
  }
  return { isBipartite: true, color };
}

export function undirectedCycleDetection(n, edges) {
  validateEdges(n, edges);
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const vis = Array(n).fill(false);
  function dfs(u, parent) {
    vis[u] = true;
    for (const v of adj[u]) {
      if (!vis[v]) {
        if (dfs(v, u)) return true;
      } else if (v !== parent) {
        return true;
      }
    }
    return false;
  }
  for (let i = 0; i < n; i++) if (!vis[i] && dfs(i, -1)) return true;
  return false;
}

export function directedCycleDetection(n, edges) {
  validateEdges(n, edges);
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const state = Array(n).fill(0);
  function dfs(u) {
    state[u] = 1;
    for (const v of adj[u]) {
      if (state[v] === 1) return true;
      if (state[v] === 0 && dfs(v)) return true;
    }
    state[u] = 2;
    return false;
  }
  for (let i = 0; i < n; i++) if (state[i] === 0 && dfs(i)) return true;
  return false;
}

export function topologicalSortKahn(n, edges) {
  validateEdges(n, edges);
  const adj = Array.from({ length: n }, () => []);
  const indeg = Array(n).fill(0);
  for (const [u, v] of edges) {
    adj[u].push(v);
    indeg[v]++;
  }
  const q = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) q.push(i);
  const order = [];
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    order.push(u);
    for (const v of adj[u]) if (--indeg[v] === 0) q.push(v);
  }
  return order.length === n ? order : [];
}

export function topologicalSortDfs(n, edges) {
  validateEdges(n, edges);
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
  for (let i = 0; i < n; i++) if (state[i] === 0 && !dfs(i)) return [];
  return post.reverse();
}

export function unweightedShortestPath(n, edges, directed = false, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed && u !== v) adj[v].push(u);
  }
  const dist = Array(n).fill(Infinity);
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

export function dijkstra(n, edges, directed = false, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    if (w < 0) throw new RangeError('Negative weight not supported by Dijkstra');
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

export function bellmanFord(n, edges, directed = false, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const dist = Array(n).fill(Infinity);
  dist[source] = 0;
  for (let pass = 0; pass < n - 1; pass++) {
    let changed = false;
    for (const [u, v, w] of edges) {
      if (dist[u] !== Infinity && dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        changed = true;
      }
      if (!directed && dist[v] !== Infinity && dist[v] + w < dist[u]) {
        dist[u] = dist[v] + w;
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const [u, v, w] of edges) {
    if ((dist[u] !== Infinity && dist[u] + w < dist[v]) || (!directed && dist[v] !== Infinity && dist[v] + w < dist[u])) {
      return { hasNegativeCycle: true, dist };
    }
  }
  return { hasNegativeCycle: false, dist };
}

export function floydWarshall(n, edges, directed = false) {
  validateEdges(n, edges);
  const dist = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of edges) {
    if (w < dist[u][v]) dist[u][v] = w;
    if (!directed && w < dist[v][u]) dist[v][u] = w;
  }
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (dist[i][k] === Infinity) continue;
      for (let j = 0; j < n; j++) {
        if (dist[k][j] !== Infinity && dist[i][k] + dist[k][j] < dist[i][j]) {
          dist[i][j] = dist[i][k] + dist[k][j];
        }
      }
    }
  }
  return dist;
}

export function dagShortestPath(n, edges, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const topo = topologicalSortKahn(n, edges.map(([u, v]) => [u, v]));
  if (topo.length !== n) return [];
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) adj[u].push([v, w]);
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

export function prim(n, edges, source = 0) {
  validateEdges(n, edges);
  if (source < 0 || source >= n) throw new RangeError('source out of range');
  const inMst = Array(n).fill(false);
  inMst[source] = true;
  let totalWeight = 0;
  let edgeCount = 0;
  for (let iter = 0; iter < n - 1; iter++) {
    let bestW = Infinity;
    let bestV = -1;
    for (const [u, v, w] of edges) {
      if (inMst[u] && !inMst[v] && w < bestW) { bestW = w; bestV = v; }
      else if (inMst[v] && !inMst[u] && w < bestW) { bestW = w; bestV = u; }
    }
    if (bestV === -1) break;
    inMst[bestV] = true;
    totalWeight += bestW;
    edgeCount++;
  }
  return { totalWeight, edgeCount };
}

export function kruskal(n, edges) {
  validateEdges(n, edges);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  let totalWeight = 0;
  let edgeCount = 0;
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    const ru = find(u);
    const rv = find(v);
    if (ru !== rv) {
      parent[rv] = ru;
      totalWeight += w;
      edgeCount++;
    }
  }
  return { totalWeight, edgeCount };
}

export function kosaraju(n, edges) {
  validateEdges(n, edges);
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

export function tarjanScc(n, edges) {
  validateEdges(n, edges);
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

export function graphBridges(n, edges) {
  validateEdges(n, edges);
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const disc = Array(n).fill(0);
  const low = Array(n).fill(0);
  const bridges = [];
  let timer = 0;
  function dfs(u, parent) {
    disc[u] = low[u] = ++timer;
    for (const v of adj[u]) {
      if (v === parent) continue;
      if (!disc[v]) {
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);
        if (low[v] > disc[u]) bridges.push([u, v]);
      } else {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
  }
  for (let i = 0; i < n; i++) if (!disc[i]) dfs(i, -1);
  return bridges;
}

export function articulationPoints(n, edges) {
  validateEdges(n, edges);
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
        if ((parent === -1 && children > 1) || (parent !== -1 && low[v] >= disc[u])) isAp[u] = true;
      } else {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
  }
  for (let i = 0; i < n; i++) if (!disc[i]) dfs(i, -1);
  return isAp.map((flag, i) => (flag ? i : -1)).filter((i) => i !== -1);
}

export class DisjointSetUnion {
  constructor(n) {
    if (!Number.isInteger(n) || n <= 0) throw new RangeError('n must be a positive integer');
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.rank = Array(n).fill(0);
    this.components = n;
  }

  find(x) {
    if (this.parent[x] !== x) this.parent[x] = this.find(this.parent[x]);
    return this.parent[x];
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return false;
    if (this.rank[ra] < this.rank[rb]) this.parent[ra] = rb;
    else if (this.rank[ra] > this.rank[rb]) this.parent[rb] = ra;
    else {
      this.parent[rb] = ra;
      this.rank[ra]++;
    }
    this.components--;
    return true;
  }
}

export function disjointSetUnion(n, edges) {
  validateEdges(n, edges);
  const dsu = new DisjointSetUnion(n);
  for (const [u, v] of edges) dsu.union(u, v);
  return {
    components: dsu.components,
    parent: Array.from({ length: n }, (_, i) => dsu.find(i)),
  };
}
