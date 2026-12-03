def binary_search_range(arr, low, high, target):
    if low > high:
        return -1
    mid = low + (high - low) // 2
    if arr[mid] == target:
        return mid
    if arr[mid] < target:
        return binary_search_range(arr, mid + 1, high, target)
    return binary_search_range(arr, low, mid - 1, target)

def binary_search_recursive(arr, target):
    if not arr:
        return -1
    return binary_search_range(arr, 0, len(arr) - 1, target)
