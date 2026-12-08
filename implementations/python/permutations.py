def unique_permutations(items):
    sorted_items = sorted(items)
    used = [False] * len(sorted_items)
    cur = []
    out = []

    def dfs():
        if len(cur) == len(sorted_items):
            out.append(list(cur))
            return
        for i, val in enumerate(sorted_items):
            if used[i]:
                continue
            if i > 0 and sorted_items[i] == sorted_items[i - 1] and not used[i - 1]:
                continue
            used[i] = True
            cur.append(val)
            dfs()
            cur.pop()
            used[i] = False

    dfs()
    return out
