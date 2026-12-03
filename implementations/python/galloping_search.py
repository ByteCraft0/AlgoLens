def galloping_search(arr, target, start_hint=0):
    n = len(arr)
    if n == 0:
        return -1
    hint = max(0, min(start_hint, n - 1))
    if arr[hint] == target:
        return hint

    if arr[hint] < target:
        prev_offset, offset = 0, 1
        while hint + offset < n and arr[hint + offset] < target:
            prev_offset = offset
            offset *= 2
        low = hint + prev_offset + 1
        high = min(hint + offset, n - 1)
    else:
        prev_offset, offset = 0, 1
        while hint - offset >= 0 and arr[hint - offset] > target:
            prev_offset = offset
            offset *= 2
        low = max(hint - offset, 0)
        high = hint - prev_offset - 1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
