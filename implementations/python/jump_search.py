import math

def jump_search(arr, target, block_size=0):
    n = len(arr)
    if n == 0:
        return -1
    stride = block_size if block_size >= 1 else max(1, math.isqrt(n))
    step = stride
    prev = 0

    while arr[min(step, n) - 1] < target:
        prev = step
        step += stride
        if prev >= n:
            return -1

    for i in range(prev, min(step, n)):
        if arr[i] == target:
            return i
        if arr[i] > target:
            return -1
    return -1
