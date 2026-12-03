def nearly_sorted_array_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if mid - 1 >= low and arr[mid - 1] == target:
            return mid - 1
        if mid + 1 <= high and arr[mid + 1] == target:
            return mid + 1

        if arr[mid] > target:
            high = mid - 2
        else:
            low = mid + 2
    return -1
