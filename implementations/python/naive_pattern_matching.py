def naive_pattern_matching(text, pattern):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (text, pattern)):
        raise ValueError("Use printable ASCII characters.")
    n, m = len(text), len(pattern)
    if m == 0:
        return list(range(n + 1))
    if m > n:
        return []
    matches = []
    for s in range(n - m + 1):
        j = 0
        while j < m and text[s + j] == pattern[j]:
            j += 1
        if j == m:
            matches.append(s)
    return matches
