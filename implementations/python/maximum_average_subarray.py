def maximum_average_subarray(values, k):
    if not isinstance(values, (list, tuple)) or any(type(x) is not int or not -2147483648 <= x <= 2147483647 for x in values):
        raise ValueError("Invalid input array.")
    if type(k) is not int or k < 1 or k > len(values):
        raise ValueError("Invalid k.")
    total = sum(values[index] for index in range(k))
    best, start = total, 0
    for right in range(k, len(values)):
        total += values[right] - values[right - k]
        if total > best:
            best, start = total, right - k + 1
    return {"start": start, "end": start + k, "average": best / k}
