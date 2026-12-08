#include <stdlib.h>

typedef struct { int weight; int value; } FkItem;

static int cmp_fk(const void *a, const void *b) {
    const FkItem *ia = (const FkItem *)a;
    const FkItem *ib = (const FkItem *)b;
    long long lhs = (long long)ib->value * ia->weight;
    long long rhs = (long long)ia->value * ib->weight;
    return (lhs > rhs) - (lhs < rhs);
}

double fractional_knapsack(int capacity, const int *weights, const int *values, int n) {
    if (capacity < 0 || n < 0 || (n > 0 && (!weights || !values))) return -1.0;
    if (n == 0 || capacity == 0) return 0.0;
    FkItem *items = (FkItem *)malloc((size_t)n * sizeof(FkItem));
    if (!items) return -1.0;
    for (int i = 0; i < n; ++i) {
        if (weights[i] <= 0 || values[i] < 0) { free(items); return -1.0; }
        items[i].weight = weights[i];
        items[i].value = values[i];
    }
    qsort(items, (size_t)n, sizeof(FkItem), cmp_fk);
    int rem = capacity;
    double total = 0.0;
    for (int i = 0; i < n && rem > 0; ++i) {
        if (items[i].weight <= rem) {
            total += (double)items[i].value;
            rem -= items[i].weight;
        } else {
            total += (double)items[i].value * ((double)rem / (double)items[i].weight);
            rem = 0;
        }
    }
    free(items);
    return total;
}
