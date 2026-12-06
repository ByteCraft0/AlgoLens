def string_rotation(first, second):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (first, second)):
        raise ValueError("Use printable ASCII characters.")
    if len(first) != len(second):
        return False
    n = len(first)
    if n == 0:
        return True

    lps = [0] * n
    length = 0
    i = 1
    while i < n:
        if second[i] == second[length]:
            length += 1
            lps[i] = length
            i += 1
        elif length > 0:
            length = lps[length - 1]
        else:
            lps[i] = 0
            i += 1

    i = 0
    j = 0
    total = 2 * n
    while i < total:
        if first[i % n] == second[j]:
            i += 1
            j += 1
            if j == n:
                return True
        elif j > 0:
            j = lps[j - 1]
        else:
            i += 1
    return False
