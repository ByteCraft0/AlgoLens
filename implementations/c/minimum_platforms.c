#include <stdlib.h>

static int cmp_int_mp(const void *a, const void *b) {
    int va = *(const int *)a, vb = *(const int *)b;
    return (va > vb) - (va < vb);
}

int minimum_platforms(const int *arrivals, const int *departures, int n) {
    if (n < 0 || (n > 0 && (!arrivals || !departures))) return -1;
    if (n == 0) return 0;
    int *arr = (int *)malloc((size_t)n * sizeof(int));
    int *dep = (int *)malloc((size_t)n * sizeof(int));
    if (!arr || !dep) { free(arr); free(dep); return -1; }
    for (int i = 0; i < n; ++i) {
        if (departures[i] < arrivals[i]) { free(arr); free(dep); return -1; }
        arr[i] = arrivals[i];
        dep[i] = departures[i];
    }
    qsort(arr, (size_t)n, sizeof(int), cmp_int_mp);
    qsort(dep, (size_t)n, sizeof(int), cmp_int_mp);
    int i = 0, j = 0, active = 0, best = 0;
    while (i < n && j < n) {
        if (arr[i] <= dep[j]) {
            active++;
            if (active > best) best = active;
            i++;
        } else {
            active--;
            j++;
        }
    }
    free(arr);
    free(dep);
    return best;
}
