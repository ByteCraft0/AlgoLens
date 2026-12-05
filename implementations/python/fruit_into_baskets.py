def fruit_into_baskets(values):
    if not isinstance(values, (list, tuple)) or any(type(x) is not int or not -2147483648 <= x <= 2147483647 for x in values):
        raise ValueError("Invalid input array.")
    left = best_start = best_length = 0
    counts = {}
    for right, entering in enumerate(values):
        counts[entering] = counts.get(entering, 0) + 1
        while len(counts) > 2:
            leaving = values[left]
            counts[leaving] -= 1
            if not counts[leaving]:
                del counts[leaving]
            left += 1
        length = right + 1 - left
        if length > best_length:
            best_start, best_length = left, length
    end = best_start + best_length
    return {"start": best_start, "end": end, "length": best_length}
