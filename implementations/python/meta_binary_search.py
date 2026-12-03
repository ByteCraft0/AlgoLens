def meta_binary_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1

    lg = max(1, (n - 1).bit_length())
    pos = 0
    for bit in range(lg - 1, -1, -1):
        if arr[pos] == target:
            return pos
        new_pos = pos | (1 << bit)
        if new_pos < n and arr[new_pos] <= target:
            pos = new_pos

    return pos if arr[pos] == target else -1
