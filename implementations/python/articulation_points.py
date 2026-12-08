def find_articulation_points(n, edges):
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
