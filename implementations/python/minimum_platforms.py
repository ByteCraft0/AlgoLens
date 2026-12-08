def minimum_platforms(arrivals, departures):
    arr = sorted(arrivals)
    dep = sorted(departures)
    i = j = active = best = 0
    while i < len(arr) and j < len(dep):
        if arr[i] <= dep[j]:
            active += 1
            best = max(best, active)
            i += 1
        else:
            active -= 1
            j += 1
    return best
