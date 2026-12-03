/* Canonical C99 implementation AI-authored for AlgoLens Phase 02.1 */
#include <stdio.h>
#include <stdlib.h>

/*
 * Uniform Binary Search (Knuth's Algorithm U, Variant of Binary Search)
 * Precomputes a uniform delta offset table delta[k] = floor((n + 2^k) / 2^(k+1))
 * so the search pointer steps solely via +/- delta[k] lookups without recomputing midpoints.
 * Time: O(1) best, O(log n) average/worst | Auxiliary Space: O(log n) delta table
 */
int uniformBinarySearch(const int arr[], int n, int target) {
    if (arr == NULL || n <= 0) {
        return -1;
    }

    int capacity = 64;
    int *delta = (int *)malloc((size_t)capacity * sizeof(int));
    if (delta == NULL) {
        return -1;
    }

    int len = 0;
    long long power = 1;
    while (1) {
        int d = (int)(((long long)n + power) / (power * 2));
        if (len >= capacity) {
            free(delta);
            return -1;
        }
        delta[len++] = d;
        if (d == 0) {
            break;
        }
        power *= 2;
    }

    int i = delta[0] - 1;
    int k = 1;
    int result = -1;
    while (k < len) {
        if (i < 0) {
            if (delta[k] == 0) break;
            i += delta[k++];
        } else if (i >= n) {
            if (delta[k] == 0) break;
            i -= delta[k++];
        } else if (arr[i] == target) {
            result = i;
            break;
        } else if (delta[k] == 0) {
            break;
        } else if (arr[i] < target) {
            i += delta[k++];
        } else {
            i -= delta[k++];
        }
    }

    free(delta);
    return result;
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 27, 34, 42, 56, 68, 81};
    int n = (int)(sizeof(arr) / sizeof(arr[0]));
    int target = 34;
    int idx = uniformBinarySearch(arr, n, target);
    printf("Uniform Binary Search target=%d -> index=%d\n", target, idx);
    return 0;
}
