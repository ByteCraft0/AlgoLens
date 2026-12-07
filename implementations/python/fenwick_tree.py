"""Fenwick Tree / Binary Indexed Tree (0-based public, 1-based internal via i & -i)."""


def fenwick_tree(initial, ops):
    n = len(initial)
    if n == 0:
        return {"values": [], "last_op_ok": len(ops) == 0}
    bit = [0] * (n + 1)

    def add(idx0, delta):
        i = idx0 + 1
        while i <= n:
            bit[i] += delta
            i += i & -i

    def prefix(idx0):
        s = 0
        i = idx0 + 1
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s

    for i, v in enumerate(initial):
        add(i, v)

    results = []
    last_ok = True
    for op in ops:
        if op[0] == "prefix":
            idx = op[1]
            if idx < 0 or idx >= n:
                last_ok = False
                continue
            results.append(prefix(idx))
            last_ok = True
        elif op[0] == "range":
            l, r = op[1], op[2]
            if l < 0 or r < l or r >= n:
                last_ok = False
                continue
            results.append(prefix(r) - (prefix(l - 1) if l > 0 else 0))
            last_ok = True
        elif op[0] == "update":
            idx, delta = op[1], op[2]
            if idx < 0 or idx >= n:
                last_ok = False
                continue
            add(idx, delta)
            last_ok = True
    return {"values": results, "last_op_ok": last_ok}
