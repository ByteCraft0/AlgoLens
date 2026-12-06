def longest_palindromic_substring(text):
    if not isinstance(text, str) or any(not 32 <= ord(c) <= 126 for c in text):
        raise ValueError("Use printable ASCII characters.")
    n = len(text)
    if n == 0:
        return {"start": 0, "end": 0, "length": 0, "substring": ""}

    best_start = 0
    best_len = 1

    def expand(left, right):
        nonlocal best_start, best_len
        while left >= 0 and right < n and text[left] == text[right]:
            length = right - left + 1
            if length > best_len:
                best_len = length
                best_start = left
            left -= 1
            right += 1

    for center in range(n):
        expand(center, center)
        expand(center, center + 1)

    return {
        "start": best_start,
        "end": best_start + best_len,
        "length": best_len,
        "substring": text[best_start:best_start + best_len],
    }
