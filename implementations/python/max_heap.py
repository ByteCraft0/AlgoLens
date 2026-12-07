"""Max Heap (array-backed binary heap)."""


def _sift_up(h, idx):
    while idx > 0:
        p = (idx - 1) // 2
        if h[idx] > h[p]:
            h[idx], h[p] = h[p], h[idx]
            idx = p
        else:
            break


def _sift_down(h, idx):
    n = len(h)
    while True:
        l = 2 * idx + 1
        r = 2 * idx + 2
        best = idx
        if l < n and h[l] > h[best]:
            best = l
        if r < n and h[r] > h[best]:
            best = r
        if best == idx:
            break
        h[idx], h[best] = h[best], h[idx]
        idx = best


def max_heap(initial, ops):
    h = list(initial)
    for i in range(len(h) // 2 - 1, -1, -1):
        _sift_down(h, i)
    last_val = 0
    last_ok = True
    for op in ops:
        if op[0] == "insert":
            h.append(op[1])
            _sift_up(h, len(h) - 1)
            last_val = op[1]
            last_ok = True
        elif op[0] == "extract":
            if not h:
                last_ok = False
                continue
            last_val = h[0]
            h[0] = h[-1]
            h.pop()
            if h:
                _sift_down(h, 0)
            last_ok = True
        elif op[0] == "peek":
            if not h:
                last_ok = False
                continue
            last_val = h[0]
            last_ok = True
    return {"values": h, "last_value": last_val, "last_op_ok": last_ok}
