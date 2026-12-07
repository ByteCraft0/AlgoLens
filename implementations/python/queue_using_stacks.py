def queue_using_stacks(ops):
    in_stack = []
    out_stack = []
    last_value = 0
    last_op_ok = True

    for op in ops:
        kind = op.get("kind")
        if kind == "enqueue":
            in_stack.append(op["value"])
            last_value = op["value"]
            last_op_ok = True
        elif kind in ("dequeue", "peek"):
            if not in_stack and not out_stack:
                last_op_ok = False
                continue
            if not out_stack:
                while in_stack:
                    out_stack.append(in_stack.pop())
            if kind == "peek":
                last_value = out_stack[-1]
            else:
                last_value = out_stack.pop()
            last_op_ok = True

    values = list(reversed(out_stack)) + in_stack
    return {"values": values, "last_value": last_value, "last_op_ok": last_op_ok}
