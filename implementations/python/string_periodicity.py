def string_periodicity(text):
    if not isinstance(text, str) or any(not 32 <= ord(c) <= 126 for c in text):
        raise ValueError("Use printable ASCII characters.")
    n = len(text)
    if n == 0:
        return {"is_periodic": False, "period": 0, "repetitions": 0, "unit": ""}

    lps = [0] * n
    length = 0
    i = 1
    while i < n:
        if text[i] == text[length]:
            length += 1
            lps[i] = length
            i += 1
        elif length > 0:
            length = lps[length - 1]
        else:
            lps[i] = 0
            i += 1

    longest_border = lps[n - 1]
    candidate = n - longest_border
    if longest_border > 0 and n % candidate == 0:
        return {
            "is_periodic": True,
            "period": candidate,
            "repetitions": n // candidate,
            "unit": text[:candidate],
        }
    return {
        "is_periodic": False,
        "period": n,
        "repetitions": 1,
        "unit": text,
    }
