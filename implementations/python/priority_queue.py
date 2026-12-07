"""Min-Priority Queue with deterministic FIFO tie-breaking."""


def _sift_up(h, idx):
    while idx > 0:
        p = (idx - 1) // 2
        if (h[idx][0], h[idx][1]) < (h[p][0], h[p][1]):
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
        if l < n and (h[l][0], h[l][1]) < (h[best][0], h[best][1]):
            best = l
        if r < n and (h[r][0], h[r][1]) < (h[best][0], h[best][1]):
            best = r
        if best == idx:
            break
        h[idx], h[best] = h[best], h[idx]
        idx = best


def priority_queue(ops):
    h = []
    seq = 1
    last_val = 0
    last_ok = True
    for op in ops:
        if op[0] == "enqueue":
            val = op[1]
            prio = op[2] if len(op) > 2 else val
            h.append((prio, seq, val))
            seq += 1
            _sift_up(h, len(h) - 1)
            last_val = val
            last_ok = True
        elif op[0] == "dequeue":
            if not h:
                last_ok = False
                continue
            last_val = h[0][2]
            h[0] = h[-1]
            h.pop()
            if h:
                _sift_down(h, 0)
            last_ok = True
        elif op[0] == "peek":
            if not h:
                last_ok = False
                continue
            last_val = h[0][2]
            last_ok = True
    return {"values": [item[2] for item in h], "last_value": last_val, "last_op_ok": last_ok}
