def array_queue(capacity, ops):
    if capacity <= 0 or capacity > 1000000:
        raise ValueError("Invalid queue capacity")
    buf = [0] * capacity
    front = 0
    rear = 0
    size = 0
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind == "enqueue":
            if rear >= capacity:
                last_op_ok = False
                continue
            buf[rear] = op["value"]
            rear += 1
            size += 1
            last_value = op["value"]
            last_op_ok = True
        elif kind == "dequeue":
            if size == 0:
                last_op_ok = False
                continue
            last_value = buf[front]
            front += 1
            size -= 1
            if size == 0:
                front = 0
                rear = 0
            last_op_ok = True
        elif kind == "peek":
            if size == 0:
                last_op_ok = False
                continue
            last_value = buf[front]
            last_op_ok = True

    values = buf[front:rear] if size > 0 else []
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
