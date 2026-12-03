def radix_sort(arr, base=10):
    if len(arr) <= 1:
        return arr
    max_val = max(arr)
    exp = 1
    while max_val // exp > 0:
        count = [0] * base
        output = [0] * len(arr)
        for num in arr:
            count[(num // exp) % base] += 1
        for d in range(1, base):
            count[d] += count[d - 1]
        for i in range(len(arr) - 1, -1, -1):
            digit = (arr[i] // exp) % base
            output[count[digit] - 1] = arr[i]
            count[digit] -= 1
        for i in range(len(arr)):
            arr[i] = output[i]
        exp *= base
    return arr
