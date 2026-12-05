def minimum_window_substring(source, pattern):
    if any(not isinstance(text, str) or any(not 32 <= ord(c) <= 126 for c in text) for text in (source, pattern)):
        raise ValueError("Use printable ASCII characters.")
    if not pattern:
        return {"start": 0, "end": 0, "length": 0, "substring": ""}
    deficit = [0] * 128
    for char in pattern:
        deficit[ord(char)] += 1
    missing = len(pattern)
    left = 0
    best = None
    for right, char in enumerate(source):
        entering = ord(char)
        if deficit[entering] > 0:
            missing -= 1
        deficit[entering] -= 1
        while not missing:
            length = right + 1 - left
            if best is None or length < best["length"]:
                best = {"start": left, "end": right + 1, "length": length}
            leaving = ord(source[left])
            deficit[leaving] += 1
            if deficit[leaving] > 0:
                missing += 1
            left += 1
    if best:
        best["substring"] = source[best["start"]:best["end"]]
    return best
