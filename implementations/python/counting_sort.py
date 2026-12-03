def counting_sort(arr):
    if len(arr) <= 1:
        return arr
    min_val, max_val = min(arr), max(arr)
    rng = max_val - min_val + 1
    count = [0] * rng
    output = [0] * len(arr)

    for x in arr:
        count[x - min_val] += 1
    for i in range(1, rng):
        count[i] += count[i - 1]
    for i in range(len(arr) - 1, -1, -1):
        key = arr[i] - min_val
        output[count[key] - 1] = arr[i]
        count[key] -= 1
    for i in range(len(arr)):
        arr[i] = output[i]
    return arr
