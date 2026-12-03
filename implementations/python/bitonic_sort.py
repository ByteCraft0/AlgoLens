def bitonic_sort(arr):
    def cas(i, j, direction):
        if (direction and arr[i] > arr[j]) or (not direction and arr[i] < arr[j]):
            arr[i], arr[j] = arr[j], arr[i]
    def merge(low, cnt, direction):
        if cnt > 1:
            k = cnt // 2
            for i in range(low, low + k):
                cas(i, i + k, direction)
            merge(low, k, direction)
            merge(low + k, k, direction)
    def sort_range(low, cnt, direction):
        if cnt > 1:
            k = cnt // 2
            sort_range(low, k, True)
            sort_range(low + k, k, False)
            merge(low, cnt, direction)
    sort_range(0, len(arr), True)
    return arr
