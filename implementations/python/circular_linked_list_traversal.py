class _Node:
    def __init__(self, data, nxt=None):
        self.data = data
        self.next = nxt


def circular_linked_list_traversal(initial):
    head = None
    tail = None
    for v in initial:
        node = _Node(v)
        if head is None:
            head = node
            tail = node
            node.next = node
        else:
            tail.next = node
            tail = node
            tail.next = head

    values = []
    if head is not None:
        p = head
        for _ in range(len(initial)):
            values.append(p.data)
            p = p.next
    return {"values": values}
