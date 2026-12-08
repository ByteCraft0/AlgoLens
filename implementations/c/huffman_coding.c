#include <stdint.h>
#include <stdlib.h>

int64_t huffman_weighted_path_length(const int *freqs, int n) {
    if (n < 0 || (n > 0 && !freqs)) return -1;
    if (n <= 1) {
        if (n == 1 && freqs[0] <= 0) return -1;
        return n == 1 ? freqs[0] : 0;
    }
    int64_t *heap = (int64_t *)malloc((size_t)n * sizeof(int64_t));
    if (!heap) return -1;
    for (int i = 0; i < n; ++i) {
        if (freqs[i] <= 0) { free(heap); return -1; }
        heap[i] = freqs[i];
    }
    int size = n;
    int64_t total_wpl = 0;
    while (size > 1) {
        int min1 = 0, min2 = 1;
        if (heap[min2] < heap[min1]) { int t = min1; min1 = min2; min2 = t; }
        for (int i = 2; i < size; ++i) {
            if (heap[i] < heap[min1]) { min2 = min1; min1 = i; }
            else if (heap[i] < heap[min2]) { min2 = i; }
        }
        int64_t merged = heap[min1] + heap[min2];
        total_wpl += merged;
        if (min1 > min2) { int t = min1; min1 = min2; min2 = t; }
        heap[min1] = merged;
        heap[min2] = heap[size - 1];
        size--;
    }
    free(heap);
    return total_wpl;
}
