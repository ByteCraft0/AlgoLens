def job_sequencing(jobs):
    if not jobs:
        return 0, 0
    sorted_jobs = sorted(jobs, key=lambda x: x[1], reverse=True)
    max_d = min(len(jobs), max(d for d, _ in sorted_jobs))
    used = [False] * max_d
    profit = 0
    count = 0
    for d, p in sorted_jobs:
        for s in range(min(max_d, d) - 1, -1, -1):
            if not used[s]:
                used[s] = True
                profit += p
                count += 1
                break
    return profit, count
