def count_distinct_in_window(values, k):
    if not isinstance(values, (list, tuple)) or any(type(x) is not int or not -2147483648 <= x <= 2147483647 for x in values):
        raise ValueError("Invalid input array.")
    if type(k) is not int or k < 1 or k > len(values):
        raise ValueError("Invalid k.")
    counts = {}
    output = []
    for right, value in enumerate(values):
        counts[value] = counts.get(value, 0) + 1
        if right >= k:
            leaving = values[right - k]
            counts[leaving] -= 1
            if not counts[leaving]:
                del counts[leaving]
        if right + 1 >= k:
            output.append(len(counts))
    return output
