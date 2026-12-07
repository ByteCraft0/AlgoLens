"""Hash Table with Double Hashing and Tombstones."""

_EMPTY = 0
_OCCUPIED = 1
_DELETED = 2


def _largest_prime_lt(n):
    for c in range(max(1, n - 1), 1, -1):
        if all(c % d != 0 for d in range(2, int(c ** 0.5) + 1)):
            return c
    return 1


def hash_double_hashing(capacity, ops):
    if capacity <= 0:
        raise ValueError("Capacity must be positive.")
    keys = [0] * capacity
    status = [_EMPTY] * capacity
    prime_r = _largest_prime_lt(capacity)
    size = 0
    found = False
    last_ok = True

    for op in ops:
        kind, key = op[0], op[1]
        h1 = ((key % capacity) + capacity) % capacity
        h2 = prime_r - (((key % prime_r) + prime_r) % prime_r)
        if h2 == 0:
            h2 = 1

        if kind == "insert":
            first_tomb = -1
            done = False
            dup = False
            for step in range(capacity):
                idx = (h1 + step * h2) % capacity
                if status[idx] == _EMPTY:
                    t = first_tomb if first_tomb != -1 else idx
                    keys[t] = key
                    status[t] = _OCCUPIED
                    size += 1
                    done = True
                    break
                if status[idx] == _OCCUPIED and keys[idx] == key:
                    dup = True
                    break
                if status[idx] == _DELETED and first_tomb == -1:
                    first_tomb = idx
            if not done and not dup and first_tomb != -1:
                keys[first_tomb] = key
                status[first_tomb] = _OCCUPIED
                size += 1
                done = True
            last_ok = done
        elif kind == "search":
            found = False
            for step in range(capacity):
                idx = (h1 + step * h2) % capacity
                if status[idx] == _EMPTY:
                    break
                if status[idx] == _OCCUPIED and keys[idx] == key:
                    found = True
                    break
            last_ok = True
        elif kind == "delete":
            deleted = False
            for step in range(capacity):
                idx = (h1 + step * h2) % capacity
                if status[idx] == _EMPTY:
                    break
                if status[idx] == _OCCUPIED and keys[idx] == key:
                    status[idx] = _DELETED
                    size -= 1
                    deleted = True
                    break
            last_ok = deleted
    return {"size": size, "found": found, "last_op_ok": last_ok}
