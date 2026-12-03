/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int start;
    int end;
    int maxVal;
} BlockIndexEntry;

/*
 * Indexed Sequential Search (Block Search, Variant of Jump Search)
 * Preprocessing builds an auxiliary index table of block boundaries and block maxima.
 * Lookup scans the index table to isolate one block, then scans that block linearly.
 * Time: O(n/b) preprocessing + O(n/b + b) lookup | Auxiliary Space: O(n/b) index table
 */
int blockSearchWithSize(const int arr[], int n, int target, int blockSize) {
    if (arr == NULL || n <= 0) {
        return -1;
    }
    int bSize = blockSize;
    if (bSize < 1) {
        bSize = (int)sqrt((double)n);
        if (bSize < 1) bSize = 1;
    }

    int numBlocks = (n + bSize - 1) / bSize;
    BlockIndexEntry *indexTable = (BlockIndexEntry *)malloc((size_t)numBlocks * sizeof(BlockIndexEntry));
    if (indexTable == NULL) {
        return -1;
    }

    for (int b = 0; b < numBlocks; b++) {
        int start = b * bSize;
        int end = start + bSize - 1;
        if (end >= n) end = n - 1;
        indexTable[b].start = start;
        indexTable[b].end = end;
        indexTable[b].maxVal = arr[end];
    }

    int targetBlock = -1;
    for (int b = 0; b < numBlocks; b++) {
        if (target <= indexTable[b].maxVal) {
            targetBlock = b;
            break;
        }
    }

    int result = -1;
    if (targetBlock != -1) {
        int start = indexTable[targetBlock].start;
        int end = indexTable[targetBlock].end;
        for (int i = start; i <= end; i++) {
            if (arr[i] == target) {
                result = i;
                break;
            }
            if (arr[i] > target) {
                break;
            }
        }
    }

    free(indexTable);
    return result;
}

int blockSearch(const int arr[], int n, int target) {
    int blockSize = (n > 0) ? (int)sqrt((double)n) : 1;
    if (blockSize < 1) blockSize = 1;
    return blockSearchWithSize(arr, n, target, blockSize);
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 27;
    int idx = blockSearch(arr, n, target);
    printf("Indexed Sequential Search target=%d -> index=%d\n", target, idx);
    return 0;
}
