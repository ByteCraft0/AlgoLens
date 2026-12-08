static void subset_rec(const int *arr, int n, int idx, int *count) {
    if (idx == n) {
        (*count)++;
        return;
    }
    subset_rec(arr, n, idx + 1, count);
    subset_rec(arr, n, idx + 1, count);
}

int recursive_subsets_count(const int *arr, int n) {
    if (n < 0 || n > 20 || (n > 0 && !arr)) return -1;
    int count = 0;
    subset_rec(arr, n, 0, &count);
    return count;
}
