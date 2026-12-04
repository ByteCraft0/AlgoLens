#include "algolens/algolens.h"
#include <stdio.h>

int main(void) {
    /* 1. Sorting an array */
    int arr[] = {38, 27, 43, 3, 9, 82, 10};
    size_t n = sizeof(arr) / sizeof(arr[0]);
    if (algolens_merge_sort(arr, n) != ALGOLENS_OK) {
        return 1;
    }
    printf("Sorted: ");
    for (size_t i = 0; i < n; i++) {
        printf("%d%s", arr[i], (i + 1 < n) ? " " : "\n");
    }

    /* 2. Searching for a target & 3. Insertion boundary */
    int idx = -1;
    int lb = -1;
    algolens_binary_search_iterative(arr, n, 27, &idx);
    algolens_lower_bound(arr, n, 28, &lb);
    printf("binary_search(27)=%d, lower_bound(28)=%d\n", idx, lb);

    /* 4. Two-pointer compaction */
    int comp[] = {1, 1, 2, 2, 5, 5, 9};
    size_t k = 0;
    algolens_remove_duplicates_sorted_array(comp, sizeof(comp) / sizeof(comp[0]), &k);
    printf("Compacted length=%lu prefix:", (unsigned long)k);
    for (size_t i = 0; i < k; i++) {
        printf(" %d", comp[i]);
    }
    printf("\n");

    /* 5. Output-array ownership and explicit cleanup */
    algolens_tuples3_t triplets;
    int nums[] = {-1, 0, 1, 2, -1, -4};
    if (algolens_three_sum(nums, sizeof(nums) / sizeof(nums[0]), 0LL, &triplets) == ALGOLENS_OK) {
        printf("three_sum count=%lu\n", (unsigned long)triplets.len);
        algolens_tuples3_free(&triplets);
    }

    /* 6. Invalid input handling */
    int neg[] = {3, -1, 2};
    algolens_status_t st = algolens_radix_sort(neg, 3);
    printf("radix_sort([-1]) status=%s\n", algolens_status_string(st));
    return 0;
}
