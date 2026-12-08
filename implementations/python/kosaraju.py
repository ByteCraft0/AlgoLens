def kosaraju_scc(n, edges):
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
