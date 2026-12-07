def array_stack(capacity, ops):
    if capacity <= 0 or capacity > 1000000:
        raise ValueError("Invalid stack capacity")
    buf = [0] * capacity
    size = 0
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind == "push":
            if size >= capacity:
                last_op_ok = False
                continue
            buf[size] = op["value"]
            size += 1
            last_value = op["value"]
            last_op_ok = True
        elif kind == "pop":
            if size == 0:
                last_op_ok = False
                continue
            size -= 1
            last_value = buf[size]
            last_op_ok = True
        elif kind == "peek":
            if size == 0:
                last_op_ok = False
                continue
            last_value = buf[size - 1]
            last_op_ok = True

    return {"values": buf[:size], "last_value": last_value, "last_op_ok": last_op_ok}
