def isomorphic_strings(first, second):
    if any(not isinstance(s, str) or any(not 32 <= ord(c) <= 126 for c in s) for s in (first, second)):
        raise ValueError("Use printable ASCII characters.")
    if len(first) != len(second):
        return False
    forward = [-1] * 128
    reverse = [-1] * 128
    for a_ch, b_ch in zip(first, second):
        a = ord(a_ch)
        b = ord(b_ch)
        if forward[a] == -1 and reverse[b] == -1:
            forward[a] = b
            reverse[b] = a
        elif forward[a] != b or reverse[b] != a:
            return False
    return True
