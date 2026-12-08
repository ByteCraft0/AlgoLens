def connected_components(n, edges):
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
