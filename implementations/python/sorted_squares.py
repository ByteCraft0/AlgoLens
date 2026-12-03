def sorted_squares(arr):
    n = len(arr)
    out = [0] * n
    left, right, write_pos = 0, n - 1, n - 1
    while left <= right:
        l_sq = arr[left] * arr[left]
        r_sq = arr[right] * arr[right]
        if l_sq > r_sq:
            out[write_pos] = l_sq
            left += 1
        else:
            out[write_pos] = r_sq
            right -= 1
        write_pos -= 1
    return out
