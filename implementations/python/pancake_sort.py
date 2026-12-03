def pancake_sort(arr):
    def flip(k):
        arr[:k + 1] = arr[:k + 1][::-1]
    for curr_size in range(len(arr), 1, -1):
        max_idx = 0
        for i in range(1, curr_size):
            if arr[i] > arr[max_idx]:
                max_idx = i
        if max_idx != curr_size - 1:
            if max_idx > 0:
                flip(max_idx)
            flip(curr_size - 1)
    return arr
