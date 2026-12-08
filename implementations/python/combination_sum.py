def combination_sum(candidates, target):
    if target < 0:
        return []
    cands = sorted(set(candidates))
    if any(c <= 0 for c in cands):
        raise ValueError("Candidates must be positive")
    out = []
    cur = []

    def dfs(start, rem):
        if rem == 0:
            out.append(list(cur))
            return
        for i in range(start, len(cands)):
            if cands[i] > rem:
                break
            cur.append(cands[i])
            dfs(i, rem - cands[i])
            cur.pop()

    dfs(0, target)
    return out
