def boyer_moore(text, pattern):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (text, pattern)):
        raise ValueError("Use printable ASCII characters.")
    n, m = len(text), len(pattern)
    if m == 0:
        return list(range(n + 1))
    if m > n:
        return []

    bad_char = [-1] * 128
    for i, ch in enumerate(pattern):
        bad_char[ord(ch)] = i

    bpos = [0] * (m + 1)
    shift = [0] * (m + 1)
    i = m
    j = m + 1
    bpos[i] = j
    while i > 0:
        while j <= m and pattern[i - 1] != pattern[j - 1]:
            if shift[j] == 0:
                shift[j] = j - i
            j = bpos[j]
        i -= 1
        j -= 1
        bpos[i] = j

    j = bpos[0]
    for i in range(m + 1):
        if shift[i] == 0:
            shift[i] = j
        if i == j:
            j = bpos[j]

    matches = []
    s = 0
    while s <= n - m:
        k = m - 1
        while k >= 0 and pattern[k] == text[s + k]:
            k -= 1
        if k < 0:
            matches.append(s)
            s += shift[0]
        else:
            bc_shift = k - bad_char[ord(text[s + k])]
            gs_shift = shift[k + 1]
            s += max(bc_shift, gs_shift)
    return matches
