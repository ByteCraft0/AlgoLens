from collections import deque

def unweighted_shortest_path(n, edges, directed=False, source=0):
    inf = 10**9
    dist = [inf] * n
    if source < 0 or source >= n:
        return dist
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed and u != v:
            adj[v].append(u)
    dist[source] = 0
    q = deque([source])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == inf:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist
