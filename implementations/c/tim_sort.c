/* Canonical C99 implementation AI-authored for AlgoLens Phase 01.COMPLETE */
#include <stdio.h>
#include <stdlib.h>

/* Educational TimSort variant (natural runs + descending reversal + insertion extension + run-stack merge invariants) */
/* Educational TIM_MIN_MERGE = 6 yields minRun in [3..5] so interactive inputs exercise multi-run merges cleanly. */
#define TIM_MIN_MERGE 6

typedef struct {
    int start;
    int len;
} TimRun;

static int computeMinRun(int n) {
    int r = 0;
    while (n >= TIM_MIN_MERGE) {
        r |= (n & 1);
        n >>= 1;
    }
    return n + r;
}

static void reverseSlice(int arr[], int lo, int hi) {
    while (lo < hi) {
        int tmp = arr[lo];
        arr[lo] = arr[hi];
        arr[hi] = tmp;
        lo++;
        hi--;
    }
}

static void insertionSortRange(int arr[], int left, int start, int right) {
    for (int i = start; i <= right; i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= left && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

static int countRunAndMakeAscending(int arr[], int lo, int hi) {
    int runHi = lo + 1;
    if (runHi > hi) {
        return 1;
    }
    if (arr[runHi] < arr[lo]) {
        /* Strictly descending run: find end then reverse stably */
        while (runHi <= hi && arr[runHi] < arr[runHi - 1]) {
            runHi++;
        }
        reverseSlice(arr, lo, runHi - 1);
    } else {
        while (runHi <= hi && arr[runHi] >= arr[runHi - 1]) {
            runHi++;
        }
    }
    return runHi - lo;
}

static int mergeRuns(int arr[], int start1, int len1, int len2) {
    int *leftBuf = (int *)malloc((size_t)len1 * sizeof(int));
    if (leftBuf == NULL) {
        return -1;
    }
    for (int i = 0; i < len1; i++) {
        leftBuf[i] = arr[start1 + i];
    }

    int i = 0;
    int j = start1 + len1;
    int end2 = j + len2;
    int k = start1;

    while (i < len1 && j < end2) {
        if (leftBuf[i] <= arr[j]) {
            arr[k++] = leftBuf[i++];
        } else {
            arr[k++] = arr[j++];
        }
    }
    while (i < len1) {
        arr[k++] = leftBuf[i++];
    }

    free(leftBuf);
    return 0;
}

int timSort(int arr[], int n) {
    if (n <= 1) {
        return 0;
    }

    int minRun = computeMinRun(n);
    TimRun *stack = (TimRun *)malloc((size_t)n * sizeof(TimRun));
    if (stack == NULL) {
        return -1;
    }
    int stackSize = 0;
    int lo = 0;

    while (lo < n) {
        int runLen = countRunAndMakeAscending(arr, lo, n - 1);
        int targetLen = (n - lo < minRun) ? (n - lo) : minRun;
        if (runLen < targetLen) {
            insertionSortRange(arr, lo, lo + runLen, lo + targetLen - 1);
            runLen = targetLen;
        }

        stack[stackSize].start = lo;
        stack[stackSize].len = runLen;
        stackSize++;
        lo += runLen;

        /* Enforce TimSort invariant: A > B + C and B > C */
        while (stackSize > 1) {
            int nIdx = stackSize - 2;
            int needMerge = 0;
            if (nIdx > 0 && stack[nIdx - 1].len <= stack[nIdx].len + stack[nIdx + 1].len) {
                needMerge = 1;
            } else if (stack[nIdx].len <= stack[nIdx + 1].len) {
                needMerge = 1;
            }
            if (!needMerge) {
                break;
            }
            if (nIdx > 0 && stack[nIdx - 1].len < stack[nIdx + 1].len) {
                nIdx--;
            }
            if (mergeRuns(arr, stack[nIdx].start, stack[nIdx].len, stack[nIdx + 1].len) != 0) {
                free(stack);
                return -1;
            }
            stack[nIdx].len += stack[nIdx + 1].len;
            if (nIdx + 2 < stackSize) {
                stack[nIdx + 1] = stack[nIdx + 2];
            }
            stackSize--;
        }
    }

    while (stackSize > 1) {
        int nIdx = stackSize - 2;
        if (nIdx > 0 && stack[nIdx - 1].len < stack[nIdx + 1].len) {
            nIdx--;
        }
        if (mergeRuns(arr, stack[nIdx].start, stack[nIdx].len, stack[nIdx + 1].len) != 0) {
            free(stack);
            return -1;
        }
        stack[nIdx].len += stack[nIdx + 1].len;
        if (nIdx + 2 < stackSize) {
            stack[nIdx + 1] = stack[nIdx + 2];
        }
        stackSize--;
    }

    free(stack);
    return 0;
}

static void printArray(const int arr[], int n) {
    for (int i = 0; i < n; i++) {
        printf("%d%s", arr[i], (i + 1 < n) ? " " : "");
    }
    printf("\n");
}

int main(void) {
    int arr[] = {38, 27, 43, 3, 9, 82, 10};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));

    printf("Original array: ");
    printArray(arr, n);

    if (timSort(arr, n) != 0) {
        fprintf(stderr, "TimSort failed: allocation error.\n");
        return 1;
    }

    printf("Sorted array:   ");
    printArray(arr, n);
    return 0;
}
