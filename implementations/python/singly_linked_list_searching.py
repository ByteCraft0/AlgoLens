class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def singly_linked_list_searching(initial, target):
    head = None
    tail = None
    for v in initial:
        node = _Node(v)
        if head is None:
            head = node
        else:
            tail.next = node
        tail = node

    p = head
    idx = 0
    while p is not None:
        if p.data == target:
            return {"found": True, "position": idx, "last_value": target}
        p = p.next
        idx += 1
    return {"found": False, "position": -1, "last_value": 0}
