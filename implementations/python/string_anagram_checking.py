def string_anagram_checking(first, second):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (first, second)):
        raise ValueError("Use printable ASCII characters.")
    if len(first) != len(second):
        return False
    counts = [0] * 128
    for a, b in zip(first, second):
        counts[ord(a)] += 1
        counts[ord(b)] -= 1
    return all(count == 0 for count in counts[32:127])
