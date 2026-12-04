#include "algolens/sorting.h"
#include "../internal.h"

/*
 * Narrowly-scoped C library adaptation of `implementations/c/quick_sort_randomized.c`.
 * Canonical file uses libc global rand(); this adaptation uses a local xorshift32
 * state so repeated and concurrent calls share zero global mutable state.
 */

static uint32_t next_u32(uint32_t *state) {
    uint32_t x = *state;
    if (x == 0u) {
        x = 0x9E3779B9u;
    }
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    *state = x;
    return x;
}

static void swap_ints(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

static int partition_lomuto(int *arr, int low, int high) {
    int pivot = arr[high];
    int i = low - 1;
    for (int j = low; j < high; j++) {
        if (arr[j] <= pivot) {
            i++;
            swap_ints(&arr[i], &arr[j]);
        }
    }
    swap_ints(&arr[i + 1], &arr[high]);
    return i + 1;
}

static void randomized_qs_rec(int *arr, int low, int high, uint32_t *rng_state) {
    if (low < high) {
        uint32_t span = (uint32_t)(high - low + 1);
        int random_idx = low + (int)(next_u32(rng_state) % span);
        swap_ints(&arr[random_idx], &arr[high]);
        int pi = partition_lomuto(arr, low, high);
        randomized_qs_rec(arr, low, pi - 1, rng_state);
        randomized_qs_rec(arr, pi + 1, high, rng_state);
    }
}

algolens_status_t algolens_randomized_quick_sort_seeded(int *arr, size_t n, uint32_t seed) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    uint32_t state = (seed == 0u) ? 0x9E3779B9u : seed;
    randomized_qs_rec(arr, 0, (int)(n - 1), &state);
    return ALGOLENS_OK;
}

algolens_status_t algolens_randomized_quick_sort(int *arr, size_t n) {
    return algolens_randomized_quick_sort_seeded(arr, n, 42u);
}
