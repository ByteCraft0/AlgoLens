def pigeonhole_sort(arr):
    if len(arr) <= 1:
        return arr
    min_val, max_val = min(arr), max(arr)
    rng = max_val - min_val + 1
    holes = [[] for _ in range(rng)]
    for x in arr:
        holes[x - min_val].append(x)
    idx = 0
    for hole in holes:
        for v in hole:
            arr[idx] = v
            idx += 1
    return arr
