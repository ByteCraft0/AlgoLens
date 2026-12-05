from collections import deque


def sliding_window_minimum(values, k):
    if not isinstance(values, (list, tuple)) or any(type(x) is not int or not -2147483648 <= x <= 2147483647 for x in values):
        raise ValueError("Invalid input array.")
    if type(k) is not int or k < 1 or k > len(values):
        raise ValueError("Invalid k.")
    queue = deque()
    output = []
    for right, value in enumerate(values):
        if queue and queue[0] <= right - k:
            queue.popleft()
        while queue and values[queue[-1]] > value:
            queue.pop()
        queue.append(right)
        if right + 1 >= k:
            output.append(values[queue[0]] if queue else None)
    return output
