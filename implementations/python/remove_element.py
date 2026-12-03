def remove_element(arr, target_val):
    write = 0
    for read in range(len(arr)):
        if arr[read] != target_val:
            arr[write] = arr[read]
            write += 1
    return write
