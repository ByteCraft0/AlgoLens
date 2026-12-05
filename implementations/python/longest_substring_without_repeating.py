def longest_substring_without_repeating(source):
    if not isinstance(source, str) or any(not 32 <= ord(c) <= 126 for c in source):
        raise ValueError("Use printable ASCII characters.")
    left = best_start = best_length = 0
    counts = {}
    for right, entering in enumerate(source):
        counts[entering] = counts.get(entering, 0) + 1
        while counts[entering] > 1:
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
