from collections import deque

def graph_bfs(n, edges, directed=False, source=0):
    if n <= 0 or source < 0 or source >= n:
        return []
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed and u != v:
            adj[v].append(u)
    visited = [False] * n
    visited[source] = True
    q = deque([source])
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in adj[u]:
            if not visited[v]:
                visited[v] = True
                q.append(v)
    return order
