def bucket_sort(arr, bucket_count=5):
    if len(arr) <= 1:
        return arr
    min_val, max_val = min(arr), max(arr)
    if min_val == max_val:
        return arr

    buckets = [[] for _ in range(bucket_count)]
    span = max_val - min_val
    for x in arr:
        b = ((x - min_val) * (bucket_count - 1)) // span
        buckets[b].append(x)

    k = 0
    for bucket in buckets:
        for i in range(1, len(bucket)):
            key = bucket[i]
            j = i - 1
            while j >= 0 and bucket[j] > key:
                bucket[j + 1] = bucket[j]
                j -= 1
            bucket[j + 1] = key
        for v in bucket:
            arr[k] = v
            k += 1
    return arr
