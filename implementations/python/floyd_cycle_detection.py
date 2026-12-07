class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def floyd_cycle_detection(values, cycle_entry_index=-1):
    if not values:
        return {"has_cycle": False, "cycle_entry": -1, "cycle_length": 0}
    if cycle_entry_index >= len(values):
        raise ValueError("Invalid cycle entry index")

    pool = [_Node(v) for v in values]
    for i in range(1, len(pool)):
        pool[i - 1].next = pool[i]
    if cycle_entry_index >= 0:
        pool[-1].next = pool[cycle_entry_index]

    head = pool[0]
    slow = head
    fast = head
    met = False
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            met = True
            break

    if not met:
        return {"has_cycle": False, "cycle_entry": -1, "cycle_length": 0}

    entry = head
    entry_pos = 0
    while entry is not slow:
        entry = entry.next
        slow = slow.next
        entry_pos += 1

    cycle_length = 1
    walker = entry.next
    while walker is not entry:
        walker = walker.next
        cycle_length += 1

    return {"has_cycle": True, "cycle_entry": entry_pos, "cycle_length": cycle_length}
