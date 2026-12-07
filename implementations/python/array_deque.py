def array_deque(capacity, ops):
    if capacity <= 0 or capacity > 1000000:
        raise ValueError("Invalid deque capacity")
    buf = [0] * capacity
    front = 0
    rear = 0
    size = 0
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind in ("insert-front", "insert-rear"):
            if size >= capacity:
                last_op_ok = False
                continue
            if size == 0:
                front = 0
                rear = 0
            elif kind == "insert-front":
                front = (front - 1) % capacity
            else:
                rear = (rear + 1) % capacity
            buf[front if kind == "insert-front" else rear] = op["value"]
            size += 1
            last_value = op["value"]
            last_op_ok = True
        elif kind in ("delete-front", "delete-rear"):
            if size == 0:
                last_op_ok = False
                continue
            is_front = kind == "delete-front"
            last_value = buf[front if is_front else rear]
            size -= 1
            if size == 0:
                front = 0
                rear = 0
            elif is_front:
                front = (front + 1) % capacity
            else:
                rear = (rear - 1) % capacity
            last_op_ok = True
        elif kind in ("peek-front", "peek-rear"):
            if size == 0:
                last_op_ok = False
                continue
            last_value = buf[front if kind == "peek-front" else rear]
            last_op_ok = True

    values = [buf[(front + k) % capacity] for k in range(size)]
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
