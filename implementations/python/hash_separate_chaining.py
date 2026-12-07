"""Hash Table with Separate Chaining."""


def hash_separate_chaining(capacity, ops):
    if capacity <= 0:
        raise ValueError("Capacity must be positive.")
    buckets = [[] for _ in range(capacity)]
    size = 0
    found = False
    last_ok = True
    for op in ops:
        kind, key = op[0], op[1]
        b = ((key % capacity) + capacity) % capacity
        if kind == "insert":
            if key in buckets[b]:
                last_ok = False
            else:
                buckets[b].append(key)
                size += 1
                last_ok = True
        elif kind == "search":
            found = key in buckets[b]
            last_ok = True
        elif kind == "delete":
            if key in buckets[b]:
                buckets[b].remove(key)
                size -= 1
                last_ok = True
            else:
                last_ok = False
    return {"size": size, "found": found, "last_op_ok": last_ok}
