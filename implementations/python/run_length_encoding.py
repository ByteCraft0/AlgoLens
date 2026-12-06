def run_length_encoding(text):
    if not isinstance(text, str) or any(not 32 <= ord(c) <= 126 for c in text):
        raise ValueError("Use printable ASCII characters.")
    n = len(text)
    runs = []
    i = 0
    while i < n:
        ch = text[i]
        run_len = 1
        while i + run_len < n and text[i + run_len] == ch:
            run_len += 1
        runs.append({"char": ch, "count": run_len})
        i += run_len
    return runs
