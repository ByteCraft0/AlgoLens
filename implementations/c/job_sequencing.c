#include <stdlib.h>

typedef struct { int deadline; int profit; } JobItem;

static int cmp_job(const void *a, const void *b) {
    const JobItem *ja = (const JobItem *)a;
    const JobItem *jb = (const JobItem *)b;
    return (jb->profit > ja->profit) - (jb->profit < ja->profit);
}

int job_sequencing(const int *deadlines, const int *profits, int n, int *out_count) {
    if (n < 0 || (n > 0 && (!deadlines || !profits))) return -1;
    if (n == 0) { if (out_count) *out_count = 0; return 0; }
    JobItem *jobs = (JobItem *)malloc((size_t)n * sizeof(JobItem));
    if (!jobs) return -1;
    int max_d = 0;
    for (int i = 0; i < n; ++i) {
        if (deadlines[i] < 0 || profits[i] < 0) { free(jobs); return -1; }
        jobs[i].deadline = deadlines[i];
        jobs[i].profit = profits[i];
        if (deadlines[i] > max_d) max_d = deadlines[i];
    }
    if (max_d > n) max_d = n;
    qsort(jobs, (size_t)n, sizeof(JobItem), cmp_job);
    int *used = max_d > 0 ? (int *)calloc((size_t)max_d, sizeof(int)) : NULL;
    if (max_d > 0 && !used) { free(jobs); return -1; }
    int total_profit = 0, count = 0;
    for (int i = 0; i < n; ++i) {
        int lim = jobs[i].deadline < max_d ? jobs[i].deadline : max_d;
        for (int s = lim - 1; s >= 0; --s) {
            if (!used[s]) {
                used[s] = 1;
                total_profit += jobs[i].profit;
                count++;
                break;
            }
        }
    }
    if (out_count) *out_count = count;
    free(used);
    free(jobs);
    return total_profit;
}
