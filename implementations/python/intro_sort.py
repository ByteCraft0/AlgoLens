def intro_sort(arr):
    n = len(arr)
    if n <= 1:
        return arr
    depth_limit = 2 * (n.bit_length() - 1)

    def insertion_sort_range(low, high):
        for i in range(low + 1, high + 1):
            key = arr[i]; j = i - 1
            while j >= low and arr[j] > key:
                arr[j + 1] = arr[j]; j -= 1
            arr[j + 1] = key

    def heapify(offset, heap_size, i):
        largest = i; l = 2 * i + 1; r = 2 * i + 2
        if l < heap_size and arr[offset + l] > arr[offset + largest]: largest = l
        if r < heap_size and arr[offset + r] > arr[offset + largest]: largest = r
        if largest != i:
            arr[offset + i], arr[offset + largest] = arr[offset + largest], arr[offset + i]
            heapify(offset, heap_size, largest)

    def heap_sort_range(low, high):
        length = high - low + 1
        for i in range(length // 2 - 1, -1, -1): heapify(low, length, i)
        for i in range(length - 1, 0, -1):
            arr[low], arr[low + i] = arr[low + i], arr[low]
            heapify(low, i, 0)

    def util(low, high, limit):
        if low >= high: return
        if high - low + 1 <= 4: insertion_sort_range(low, high); return
        if limit == 0: heap_sort_range(low, high); return
        pivot = arr[high]; i = low - 1
        for j in range(low, high):
            if arr[j] <= pivot:
                i += 1; arr[i], arr[j] = arr[j], arr[i]
        arr[i + 1], arr[high] = arr[high], arr[i + 1]
        pi = i + 1
        util(low, pi - 1, limit - 1)
        util(pi + 1, high, limit - 1)

    util(0, n - 1, depth_limit)
    return arr
