def maximum_consecutive_ones_iii(values, k):
    if not isinstance(values, (list, tuple)) or any(type(x) is not int or not -2147483648 <= x <= 2147483647 or x not in (0, 1) for x in values):
        raise ValueError("Invalid input array.")
    if type(k) is not int or k < 0:
        raise ValueError("Invalid k.")
    left = best_start = best_length = 0
    zeros = 0
    for right, entering in enumerate(values):
        zeros += entering == 0
        while zeros > k:
            zeros -= values[left] == 0
            left += 1
        length = right + 1 - left
        if length > best_length:
            best_start, best_length = left, length
    end = best_start + best_length
    return {"start": best_start, "end": end, "length": best_length}
