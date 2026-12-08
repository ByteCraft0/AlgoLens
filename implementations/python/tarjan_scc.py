def tarjan_scc(n, edges):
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
