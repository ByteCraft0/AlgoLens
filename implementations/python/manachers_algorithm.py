def manachers_algorithm(text):
    if not isinstance(text, str) or any(not 32 <= ord(c) <= 126 for c in text):
        raise ValueError("Use printable ASCII characters.")
    n = len(text)
    if n == 0:
        return {"start": 0, "end": 0, "length": 0, "substring": ""}

    t_len = 2 * n + 1
    t = [-1] * t_len
    for i, ch in enumerate(text):
        t[2 * i + 1] = ord(ch)
    radius = [0] * t_len

    center = 0
    right = 0
    best_len = 0
    best_start = 0

    for i in range(t_len):
        if i < right:
            radius[i] = min(right - i, radius[2 * center - i])
        while i - radius[i] - 1 >= 0 and i + radius[i] + 1 < t_len and t[i - radius[i] - 1] == t[i + radius[i] + 1]:
            radius[i] += 1
        if i + radius[i] > right:
            center = i
            right = i + radius[i]
        if radius[i] > best_len:
            best_len = radius[i]
            best_start = (i - radius[i]) // 2

    return {
        "start": best_start,
        "end": best_start + best_len,
        "length": best_len,
        "substring": text[best_start:best_start + best_len],
    }
