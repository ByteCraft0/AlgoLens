def fractional_knapsack(capacity, items):
    if capacity < 0:
        raise ValueError("Capacity must be nonnegative")
    sorted_items = sorted(items, key=lambda x: x[1] / x[0], reverse=True)
    rem = capacity
    total = 0.0
    for w, v in sorted_items:
        if rem <= 0:
            break
        if w <= rem:
            total += v
            rem -= w
        else:
            total += v * (rem / w)
            rem = 0
    return total
