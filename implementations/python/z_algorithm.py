def z_algorithm(text, pattern):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (text, pattern)):
        raise ValueError("Use printable ASCII characters.")
    n, m = len(text), len(pattern)
    if m == 0:
        return list(range(n + 1))
    if m > n:
        return []

    combined = [ord(c) for c in pattern] + [-1] + [ord(c) for c in text]
    total = len(combined)
    z = [0] * total
    left = 0
    right = 0
    for i in range(1, total):
        if i <= right:
            z[i] = min(right - i + 1, z[i - left])
        while i + z[i] < total and combined[z[i]] == combined[i + z[i]]:
            z[i] += 1
        if i + z[i] - 1 > right:
            left = i
            right = i + z[i] - 1

    return [i - m - 1 for i in range(m + 1, total) if z[i] == m]
