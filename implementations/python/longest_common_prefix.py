def longest_common_prefix(strings):
    if not isinstance(strings, (list, tuple)):
        raise ValueError("Expected a sequence of strings.")
    for item in strings:
        if not isinstance(item, str) or any(not 32 <= ord(c) <= 126 for c in item):
            raise ValueError("Use printable ASCII characters.")
    if not strings:
        return ""

    prefix_len = len(strings[0])
    for item in strings[1:]:
        limit = min(prefix_len, len(item))
        j = 0
        while j < limit and strings[0][j] == item[j]:
            j += 1
        prefix_len = j
        if prefix_len == 0:
            break
    return strings[0][:prefix_len]
