def recursive_subsets(items):
    res = []
    cur = []

    def dfs(idx):
        if idx == len(items):
            res.append(list(cur))
            return
        cur.append(items[idx])
        dfs(idx + 1)
        cur.pop()
        dfs(idx + 1)

    dfs(0)
    return res
