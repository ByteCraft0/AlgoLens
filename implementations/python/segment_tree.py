"""Segment Tree (range-sum queries and point updates, 0-based inclusive)."""


def segment_tree(initial, ops):
    n = len(initial)
    if n == 0:
        return {"values": [], "last_op_ok": len(ops) == 0}
    tree = [0] * (4 * n)

    def build(node, l, r):
        if l == r:
            tree[node] = initial[l]
            return
        mid = (l + r) // 2
        build(node * 2, l, mid)
        build(node * 2 + 1, mid + 1, r)
        tree[node] = tree[node * 2] + tree[node * 2 + 1]

    def update(node, l, r, idx, val):
        if l == r:
            tree[node] = val
            return
        mid = (l + r) // 2
        if idx <= mid:
            update(node * 2, l, mid, idx, val)
        else:
            update(node * 2 + 1, mid + 1, r, idx, val)
        tree[node] = tree[node * 2] + tree[node * 2 + 1]

    def query(node, l, r, ql, qr):
        if qr < l or r < ql:
            return 0
        if ql <= l and r <= qr:
            return tree[node]
        mid = (l + r) // 2
        return query(node * 2, l, mid, ql, qr) + query(node * 2 + 1, mid + 1, r, ql, qr)

    build(1, 0, n - 1)
    results = []
    last_ok = True
    for op in ops:
        if op[0] == "query":
            l, r = op[1], op[2]
            if l < 0 or r < l or r >= n:
                last_ok = False
                continue
            results.append(query(1, 0, n - 1, l, r))
            last_ok = True
        elif op[0] == "update":
            idx, val = op[1], op[2]
            if idx < 0 or idx >= n:
                last_ok = False
                continue
            update(1, 0, n - 1, idx, val)
            last_ok = True
    return {"values": results, "last_op_ok": last_ok}
