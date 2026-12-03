def tim_sort_edu(arr):
    n = len(arr)
    if n <= 1:
        return arr
    r, m = 0, n
    while m >= 6:
        r |= (m & 1)
        m >>= 1
    min_run = m + r
    stack = []
    def merge_runs(s1, l1, l2):
        left = arr[s1:s1 + l1]
        i, j, end2, k = 0, s1 + l1, s1 + l1 + l2, s1
        while i < l1 and j < end2:
            if left[i] <= arr[j]:
                arr[k] = left[i]; i += 1
            else:
                arr[k] = arr[j]; j += 1
            k += 1
        while i < l1:
            arr[k] = left[i]; i += 1; k += 1
    lo = 0
    while lo < n:
        hi = lo + 1
        if hi < n and arr[hi] < arr[lo]:
            while hi < n and arr[hi] < arr[hi - 1]: hi += 1
            arr[lo:hi] = arr[lo:hi][::-1]
        else:
            while hi < n and arr[hi] >= arr[hi - 1]: hi += 1
        target = min(min_run, n - lo)
        if hi - lo < target:
            for i in range(hi, lo + target):
                key = arr[i]; j = i - 1
                while j >= lo and arr[j] > key:
                    arr[j + 1] = arr[j]; j -= 1
                arr[j + 1] = key
            hi = lo + target
        stack.append([lo, hi - lo])
        lo = hi
        while len(stack) > 1:
            k = len(stack) - 2
            if (k > 0 and stack[k - 1][1] <= stack[k][1] + stack[k + 1][1]) or stack[k][1] <= stack[k + 1][1]:
                if k > 0 and stack[k - 1][1] < stack[k + 1][1]: k -= 1
                merge_runs(stack[k][0], stack[k][1], stack[k + 1][1])
                stack[k][1] += stack[k + 1][1]
                stack.pop(k + 1)
            else:
                break
    while len(stack) > 1:
        k = len(stack) - 2
        if k > 0 and stack[k - 1][1] < stack[k + 1][1]: k -= 1
        merge_runs(stack[k][0], stack[k][1], stack[k + 1][1])
        stack[k][1] += stack[k + 1][1]
        stack.pop(k + 1)
    return arr
