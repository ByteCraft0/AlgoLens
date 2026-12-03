def uniform_binary_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1

    delta = []
    power = 1
    while True:
        d = (n + power) // (power * 2)
        delta.append(d)
        if d == 0:
            break
        power *= 2

    i = delta[0] - 1
    k = 1
    while k < len(delta):
        if i < 0:
            if delta[k] == 0:
                return -1
            i += delta[k]
            k += 1
        elif i >= n:
            if delta[k] == 0:
                return -1
            i -= delta[k]
            k += 1
        elif arr[i] == target:
            return i
        elif delta[k] == 0:
            return -1
        elif arr[i] < target:
            i += delta[k]
            k += 1
        else:
            i -= delta[k]
            k += 1
    return -1
