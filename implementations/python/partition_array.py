def partition_array(arr, pivot):
    boundary = 0
    for scan in range(len(arr)):
        if arr[scan] < pivot:
            if boundary != scan:
                arr[boundary], arr[scan] = arr[scan], arr[boundary]
            boundary += 1
    return boundary
