def finite_automaton_pattern_matching(text, pattern):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (text, pattern)):
        raise ValueError("Use printable ASCII characters.")
    n, m = len(text), len(pattern)
    if m == 0:
        return list(range(n + 1))
    if m > n:
        return []

    alphabet = 128
    delta = [[0] * alphabet for _ in range(m + 1)]
    delta[0][ord(pattern[0])] = 1
    lps = 0
    for state in range(1, m + 1):
        delta[state][:] = delta[lps]
        if state < m:
            next_ch = ord(pattern[state])
            delta[state][next_ch] = state + 1
            lps = delta[lps][next_ch]

    matches = []
    state = 0
    for i, ch in enumerate(text):
        state = delta[state][ord(ch)]
        if state == m:
            matches.append(i + 1 - m)
    return matches
