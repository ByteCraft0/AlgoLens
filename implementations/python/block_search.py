import math

def block_search(arr, target, block_size=0):
    n = len(arr)
    if n == 0:
        return -1
    b_size = block_size if block_size >= 1 else max(1, math.isqrt(n))
    index_table = []
    for start in range(0, n, b_size):
        end = min(start + b_size - 1, n - 1)
        index_table.append((start, end, arr[end]))

    target_block = None
    for b, (start, end, max_val) in enumerate(index_table):
        if target <= max_val:
            target_block = (start, end)
            break
    if target_block is None:
        return -1

    for i in range(target_block[0], target_block[1] + 1):
        if arr[i] == target:
            return i
        if arr[i] > target:
            return -1
    return -1
