def longest_repeating_character_replacement(source, k):
    if not isinstance(source, str) or any(not 32 <= ord(c) <= 126 for c in source):
        raise ValueError("Use printable ASCII characters.")
    if type(k) is not int or k < 0:
        raise ValueError("Invalid k.")
    left = best_start = best_length = 0
    counts = {}
    for right, entering in enumerate(source):
        counts[entering] = counts.get(entering, 0) + 1
        while right + 1 - left - max(counts.values()) > k:
            leaving = source[left]
            counts[leaving] -= 1
            if not counts[leaving]:
                del counts[leaving]
            left += 1
        length = right + 1 - left
        if length > best_length:
            best_start, best_length = left, length
    end = best_start + best_length
    return {"start": best_start, "end": end, "length": best_length, "substring": source[best_start:end]}
