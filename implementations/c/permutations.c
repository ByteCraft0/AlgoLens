#include <stdlib.h>

static int cmp_int_perm(const void *a, const void *b) {
    int va = *(const int *)a, vb = *(const int *)b;
    return (va > vb) - (va < vb);
}

static void perm_dfs(const int *sorted, int n, int depth, int *used, int *count) {
    if (depth == n) {
        (*count)++;
        return;
    }
    for (int i = 0; i < n; ++i) {
        if (used[i]) continue;
        if (i > 0 && sorted[i] == sorted[i - 1] && !used[i - 1]) continue;
        used[i] = 1;
        perm_dfs(sorted, n, depth + 1, used, count);
        used[i] = 0;
    }
}

int count_unique_permutations(const int *arr, int n) {
    if (n < 0 || n > 10 || (n > 0 && !arr)) return -1;
    if (n == 0) return 1;
    int *sorted = (int *)malloc((size_t)n * sizeof(int));
    int *used = (int *)calloc((size_t)n, sizeof(int));
    if (!sorted || !used) { free(sorted); free(used); return -1; }
    for (int i = 0; i < n; ++i) sorted[i] = arr[i];
    qsort(sorted, (size_t)n, sizeof(int), cmp_int_perm);
    int count = 0;
    perm_dfs(sorted, n, 0, used, &count);
    free(sorted);
    free(used);
    return count;
}
