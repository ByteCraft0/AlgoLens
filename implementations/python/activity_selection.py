def activity_selection(activities):
    sorted_acts = sorted(activities, key=lambda x: (x[1], x[0]))
    accepted = []
    last_finish = float("-inf")
    for s, f in sorted_acts:
        if s >= last_finish:
            accepted.append((s, f))
            last_finish = f
    return accepted
