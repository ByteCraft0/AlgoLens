#include <stdlib.h>

static int cmp_int_cs(const void *a, const void *b) {
    int va = *(const int *)a, vb = *(const int *)b;
    return (va > vb) - (va < vb);
}

static void cs_dfs(const int *cands, int n, int idx, int rem, int *count) {
    if (rem == 0) { (*count)++; return; }
    for (int i = idx; i < n; ++i) {
        if (i > idx && cands[i] == cands[i - 1]) continue;
        if (cands[i] > rem) break;
        cs_dfs(cands, n, i, rem - cands[i], count);
    }
}

int combination_sum_count(const int *cands, int n, int target) {
    if (target < 0 || n < 0 || (n > 0 && !cands)) return -1;
    if (target == 0) return 1;
    if (n == 0) return 0;
    for (int i = 0; i < n; ++i) if (cands[i] <= 0) return -1;
    int *sorted = (int *)malloc((size_t)n * sizeof(int));
    if (!sorted) return -1;
    for (int i = 0; i < n; ++i) sorted[i] = cands[i];
    qsort(sorted, (size_t)n, sizeof(int), cmp_int_cs);
    int count = 0;
    cs_dfs(sorted, n, 0, target, &count);
    free(sorted);
    return count;
}
