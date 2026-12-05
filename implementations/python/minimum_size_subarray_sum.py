def minimum_size_subarray_sum(values, target):
    if not isinstance(values, (list, tuple)) or any(type(x) is not int or not -2147483648 <= x <= 2147483647 or x <= 0 for x in values):
        raise ValueError("Invalid input array.")
    if type(target) is not int or target < 1:
        raise ValueError("Invalid target.")
    total = left = 0
    best = None
    for right, value in enumerate(values):
        total += value
        while total >= target:
            length = right + 1 - left
            if best is None or length < best["length"]:
                best = {"start": left, "end": right + 1, "length": length}
            total -= values[left]
            left += 1
    return best
