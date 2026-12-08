#include <stdlib.h>

typedef struct { int start; int finish; } ActivityItem;

static int cmp_act(const void *a, const void *b) {
    const ActivityItem *aa = (const ActivityItem *)a;
    const ActivityItem *bb = (const ActivityItem *)b;
    if (aa->finish != bb->finish) return (aa->finish > bb->finish) - (aa->finish < bb->finish);
    return (aa->start > bb->start) - (aa->start < bb->start);
}

int activity_selection(const int *starts, const int *finishes, int n) {
    if (n < 0 || (n > 0 && (!starts || !finishes))) return -1;
    if (n == 0) return 0;
    ActivityItem *arr = (ActivityItem *)malloc((size_t)n * sizeof(ActivityItem));
    if (!arr) return -1;
    for (int i = 0; i < n; ++i) {
        if (finishes[i] < starts[i]) { free(arr); return -1; }
        arr[i].start = starts[i];
        arr[i].finish = finishes[i];
    }
    qsort(arr, (size_t)n, sizeof(ActivityItem), cmp_act);
    int count = 1, last_finish = arr[0].finish;
    for (int i = 1; i < n; ++i) {
        if (arr[i].start >= last_finish) {
            count++;
            last_finish = arr[i].finish;
        }
    }
    free(arr);
    return count;
}
