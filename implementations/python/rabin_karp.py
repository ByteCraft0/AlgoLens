def rabin_karp(text, pattern):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (text, pattern)):
        raise ValueError("Use printable ASCII characters.")
    n, m = len(text), len(pattern)
    if m == 0:
        return list(range(n + 1))
    if m > n:
        return []

    base = 256
    mod = 101
    high_pow = 1
    for _ in range(m - 1):
        high_pow = (high_pow * base) % mod

    pattern_hash = 0
    window_hash = 0
    for i in range(m):
        pattern_hash = (pattern_hash * base + ord(pattern[i])) % mod
        window_hash = (window_hash * base + ord(text[i])) % mod

    matches = []
    for s in range(n - m + 1):
        if window_hash == pattern_hash:
            j = 0
            while j < m and text[s + j] == pattern[j]:
                j += 1
            if j == m:
                matches.append(s)
        if s < n - m:
            outgoing = (ord(text[s]) * high_pow) % mod
            window_hash = (window_hash - outgoing + mod) % mod
            window_hash = (window_hash * base + ord(text[s + m])) % mod
    return matches
