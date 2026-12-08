import heapq

def prim_mst_weight(n, edges, source=0):
    if n <= 0:
        return 0
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        if u != v:
            adj[v].append((u, w))
    in_mst = [False] * n
    pq = [(0, source)]
    total = 0
    while pq:
        w, u = heapq.heappop(pq)
        if in_mst[u]:
            continue
        in_mst[u] = True
        total += w
        for v, wt in adj[u]:
            if not in_mst[v]:
                heapq.heappush(pq, (wt, v))
    return total
