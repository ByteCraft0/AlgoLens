def find_all_anagrams(source, pattern):
    if any(not isinstance(text, str) or any(not 32 <= ord(c) <= 126 for c in text) for text in (source, pattern)):
        raise ValueError("Use printable ASCII characters.")
    if not pattern:
        return list(range(len(source) + 1))
    deficit = [0] * 128
    for char in pattern:
        deficit[ord(char)] += 1
    missing = len(pattern)
    left = 0
    matches = []
    for right, char in enumerate(source):
        entering = ord(char)
        if deficit[entering] > 0:
            missing -= 1
        deficit[entering] -= 1
        if right + 1 - left == len(pattern):
            if not missing:
                matches.append(left)
            leaving = ord(source[left])
            deficit[leaving] += 1
            if deficit[leaving] > 0:
                missing += 1
            left += 1
    return matches
