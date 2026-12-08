"""AlgoLens Standalone Python 3 Graph Algorithms Module (20 Curriculum APIs)."""

from collections import deque
import heapq


def _validate_edges(n, edges):
    if n <= 0:
        raise ValueError("n must be positive")
    for e in edges:
        if e[0] < 0 or e[0] >= n or e[1] < 0 or e[1] >= n:
            raise ValueError("Edge endpoint out of range")


def graph_bfs(n, edges, directed=False, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed and u != v:
            adj[v].append(u)
    for row in adj:
        row.sort()
    vis = [False] * n
    vis[source] = True
    q = deque([source])
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            if not vis[v]:
                vis[v] = True
                q.append(v)
    return order


def graph_dfs(n, edges, directed=False, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed and u != v:
            adj[v].append(u)
    for row in adj:
        row.sort()
    vis = [False] * n
    order = []

    def dfs(u):
        vis[u] = True
        order.append(u)
        for v in adj[u]:
            if not vis[v]:
                dfs(v)

    dfs(source)
    return order


def connected_components(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    comp = [-1] * n
    count = 0

    def dfs(u, cid):
        comp[u] = cid
        for v in adj[u]:
            if comp[v] == -1:
                dfs(v, cid)

    for i in range(n):
        if comp[i] == -1:
            dfs(i, count)
            count += 1
    return count, comp


def bipartite_graph_checking(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    color = [-1] * n
    for start in range(n):
        if color[start] != -1:
            continue
        color[start] = 0
        q = deque([start])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if color[v] == -1:
                    color[v] = 1 - color[u]
                    q.append(v)
                elif color[v] == color[u]:
                    return False, color
    return True, color


def undirected_cycle_detection(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    vis = [False] * n

    def dfs(u, p):
        vis[u] = True
        for v in adj[u]:
            if not vis[v]:
                if dfs(v, u):
                    return True
            elif v != p:
                return True
        return False

    return any(not vis[i] and dfs(i, -1) for i in range(n))


def directed_cycle_detection(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    state = [0] * n

    def dfs(u):
        state[u] = 1
        for v in adj[u]:
            if state[v] == 1:
                return True
            if state[v] == 0 and dfs(v):
                return True
        state[u] = 2
        return False

    return any(state[i] == 0 and dfs(i) for i in range(n))


def topological_sort_kahn(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []


def topological_sort_dfs(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    state = [0] * n
    post = []

    def dfs(u):
        state[u] = 1
        for v in adj[u]:
            if state[v] == 1:
                return False
            if state[v] == 0 and not dfs(v):
                return False
        state[u] = 2
        post.append(u)
        return True

    for i in range(n):
        if state[i] == 0 and not dfs(i):
            return []
    return post[::-1]


def unweighted_shortest_path(n, edges, directed=False, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    inf = 10**9
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed and u != v:
            adj[v].append(u)
    dist = [inf] * n
    dist[source] = 0
    q = deque([source])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == inf:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist


def dijkstra(n, edges, directed=False, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    inf = 10**9
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        if w < 0:
            raise ValueError("Negative edge weight not supported by Dijkstra")
        adj[u].append((v, w))
        if not directed and u != v:
            adj[v].append((u, w))
    dist = [inf] * n
    dist[source] = 0
    pq = [(0, source)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                heapq.heappush(pq, (dist[v], v))
    return dist


def bellman_ford(n, edges, directed=False, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    inf = 10**9
    dist = [inf] * n
    dist[source] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] != inf and dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
            if not directed and dist[v] != inf and dist[v] + w < dist[u]:
                dist[u] = dist[v] + w
                changed = True
        if not changed:
            break
    for u, v, w in edges:
        if dist[u] != inf and dist[u] + w < dist[v]:
            return True, dist
        if not directed and dist[v] != inf and dist[v] + w < dist[u]:
            return True, dist
    return False, dist


def floyd_warshall(n, edges, directed=False):
    _validate_edges(n, edges)
    inf = 10**9
    dist = [[0 if i == j else inf for j in range(n)] for i in range(n)]
    for u, v, w in edges:
        dist[u][v] = min(dist[u][v], w)
        if not directed:
            dist[v][u] = min(dist[v][u], w)
    for k in range(n):
        for i in range(n):
            if dist[i][k] == inf:
                continue
            for j in range(n):
                if dist[k][j] != inf and dist[i][k] + dist[k][j] < dist[i][j]:
                    dist[i][j] = dist[i][k] + dist[k][j]
    return dist


def dag_shortest_path(n, edges, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    topo = topological_sort_kahn(n, [(u, v) for u, v, _ in edges])
    if not topo:
        return []
    inf = 10**9
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [inf] * n
    dist[source] = 0
    for u in topo:
        if dist[u] == inf:
            continue
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist


def prim(n, edges, source=0):
    _validate_edges(n, edges)
    if source < 0 or source >= n:
        raise ValueError("source out of range")
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        if u != v:
            adj[v].append((u, w))
    in_mst = [False] * n
    pq = [(0, source)]
    total = 0
    count = 0
    while pq:
        w, u = heapq.heappop(pq)
        if in_mst[u]:
            continue
        in_mst[u] = True
        total += w
        count += 1
        for v, wt in adj[u]:
            if not in_mst[v]:
                heapq.heappush(pq, (wt, v))
    return total, max(0, count - 1)


def kruskal(n, edges):
    _validate_edges(n, edges)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    count = 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[rv] = ru
            total += w
            count += 1
    return total, count


def kosaraju(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    rev = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        rev[v].append(u)
    vis = [False] * n
    stack = []

    def dfs1(u):
        vis[u] = True
        for v in adj[u]:
            if not vis[v]:
                dfs1(v)
        stack.append(u)

    for i in range(n):
        if not vis[i]:
            dfs1(i)
    comp = [-1] * n
    count = 0

    def dfs2(u, cid):
        comp[u] = cid
        for v in rev[u]:
            if comp[v] == -1:
                dfs2(v, cid)

    while stack:
        u = stack.pop()
        if comp[u] == -1:
            dfs2(u, count)
            count += 1
    return count, comp


def tarjan_scc(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    disc = [0] * n
    low = [0] * n
    on_stack = [False] * n
    stack = []
    comp = [-1] * n
    timer = [0]
    scc_count = [0]

    def dfs(u):
        timer[0] += 1
        disc[u] = low[u] = timer[0]
        stack.append(u)
        on_stack[u] = True
        for v in adj[u]:
            if not disc[v]:
                dfs(v)
                low[u] = min(low[u], low[v])
            elif on_stack[v]:
                low[u] = min(low[u], disc[v])
        if low[u] == disc[u]:
            while True:
                w = stack.pop()
                on_stack[w] = False
                comp[w] = scc_count[0]
                if w == u:
                    break
            scc_count[0] += 1

    for i in range(n):
        if not disc[i]:
            dfs(i)
    return scc_count[0], comp


def graph_bridges(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    disc = [0] * n
    low = [0] * n
    timer = [0]
    bridges = []

    def dfs(u, parent):
        timer[0] += 1
        disc[u] = low[u] = timer[0]
        for v in adj[u]:
            if v == parent:
                continue
            if not disc[v]:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] > disc[u]:
                    bridges.append((u, v))
            else:
                low[u] = min(low[u], disc[v])

    for i in range(n):
        if not disc[i]:
            dfs(i, -1)
    return bridges


def articulation_points(n, edges):
    _validate_edges(n, edges)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    disc = [0] * n
    low = [0] * n
    is_ap = [False] * n
    timer = [0]

    def dfs(u, parent):
        timer[0] += 1
        disc[u] = low[u] = timer[0]
        children = 0
        for v in adj[u]:
            if v == parent:
                continue
            if not disc[v]:
                children += 1
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if (parent == -1 and children > 1) or (parent != -1 and low[v] >= disc[u]):
                    is_ap[u] = True
            else:
                low[u] = min(low[u], disc[v])

    for i in range(n):
        if not disc[i]:
            dfs(i, -1)
    return [i for i, flag in enumerate(is_ap) if flag]


class DisjointSetUnion:
    def __init__(self, n):
        if n <= 0:
            raise ValueError("n must be positive")
        self.parent = list(range(n))
        self.rank = [0] * n
        self.components = n

    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            self.parent[ra] = rb
        elif self.rank[ra] > self.rank[rb]:
            self.parent[rb] = ra
        else:
            self.parent[rb] = ra
            self.rank[ra] += 1
        self.components -= 1
        return True


def disjoint_set_union(n, edges):
    _validate_edges(n, edges)
    dsu = DisjointSetUnion(n)
    for u, v in edges:
        dsu.union(u, v)
    return dsu.components, [dsu.find(i) for i in range(n)]


__all__ = [
    "graph_bfs",
    "graph_dfs",
    "connected_components",
    "bipartite_graph_checking",
    "undirected_cycle_detection",
    "directed_cycle_detection",
    "topological_sort_kahn",
    "topological_sort_dfs",
    "unweighted_shortest_path",
    "dijkstra",
    "bellman_ford",
    "floyd_warshall",
    "dag_shortest_path",
    "prim",
    "kruskal",
    "kosaraju",
    "tarjan_scc",
    "graph_bridges",
    "articulation_points",
    "disjoint_set_union",
    "DisjointSetUnion",
]
