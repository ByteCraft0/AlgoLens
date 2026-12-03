def strand_sort(arr):
    remaining = list(arr)
    result = []
    while remaining:
        strand = [remaining[0]]
        next_rem = []
        for x in remaining[1:]:
            if x >= strand[-1]:
                strand.append(x)
            else:
                next_rem.append(x)
        remaining = next_rem
        merged, i, j = [], 0, 0
        while i < len(result) and j < len(strand):
            if result[i] <= strand[j]:
                merged.append(result[i]); i += 1
            else:
                merged.append(strand[j]); j += 1
        merged.extend(result[i:])
        merged.extend(strand[j:])
        result = merged
    arr[:] = result
    return arr
