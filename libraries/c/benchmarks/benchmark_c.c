#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#elif defined(__unix__) || defined(__APPLE__)
#ifndef _POSIX_C_SOURCE
#define _POSIX_C_SOURCE 199309L
#endif
#include <time.h>
#else
#include <time.h>
#endif

#include "algolens/algolens.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static double now_us(void) {
#if defined(_WIN32)
    static LARGE_INTEGER freq;
    static int inited = 0;
    LARGE_INTEGER counter;
    if (!inited) {
        QueryPerformanceFrequency(&freq);
        inited = 1;
    }
    QueryPerformanceCounter(&counter);
    return ((double)counter.QuadPart * 1000000.0) / (double)freq.QuadPart;
#elif defined(CLOCK_MONOTONIC)
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (double)ts.tv_sec * 1000000.0 + (double)ts.tv_nsec / 1000.0;
#else
    return ((double)clock() * 1000000.0) / (double)CLOCKS_PER_SEC;
#endif
}

static uint32_t lcg_next(uint32_t *state) {
    *state = (*state) * 1664525u + 1013904223u;
    return *state;
}

static void fill_distribution(int *dst, size_t n, const char *dist) {
    uint32_t rng = 42u;
    if (strcmp(dist, "sorted") == 0) {
        for (size_t i = 0; i < n; i++) dst[i] = (int)i;
    } else if (strcmp(dist, "reverse") == 0) {
        for (size_t i = 0; i < n; i++) dst[i] = (int)(n - i);
    } else if (strcmp(dist, "duplicates") == 0) {
        for (size_t i = 0; i < n; i++) dst[i] = (int)(lcg_next(&rng) % 16u);
    } else {
        for (size_t i = 0; i < n; i++) dst[i] = (int)(lcg_next(&rng) % 10000u);
    }
}

static int cmp_double(const void *a, const void *b) {
    double da = *(const double *)a;
    double db = *(const double *)b;
    return (da > db) - (da < db);
}

typedef algolens_status_t (*c_sort_fn)(int *, size_t);

typedef struct {
    const char *id;
    c_sort_fn fn;
} sort_bench_entry_t;

static void print_stats_json(
    const char *id,
    const char *category,
    const char *dist,
    size_t n,
    double *samples,
    size_t reps,
    int first_entry
) {
    qsort(samples, reps, sizeof(double), cmp_double);
    double min_v = samples[0];
    double max_v = samples[reps - 1];
    double med_v = samples[reps / 2];
    if (!first_entry) printf(",\n");
    printf(
        "    {\"id\":\"%s\",\"category\":\"%s\",\"distribution\":\"%s\",\"n\":%lu,\"warmup\":2,\"reps\":%lu,\"min_us\":%.3f,\"median_us\":%.3f,\"max_us\":%.3f}",
        id, category, dist, (unsigned long)n, (unsigned long)reps, min_v, med_v, max_v
    );
}

int main(void) {
    const sort_bench_entry_t sorts[] = {
        {"bubble-sort", algolens_bubble_sort},
        {"insertion-sort", algolens_insertion_sort},
        {"merge-sort", algolens_merge_sort},
        {"quick-sort-lomuto", algolens_quick_sort_lomuto},
        {"heap-sort", algolens_heap_sort},
        {"tim-sort", algolens_tim_sort},
        {"counting-sort", algolens_counting_sort}
    };
    const char *dists[] = {"random", "sorted", "reverse", "duplicates"};
    const size_t sort_sizes[] = {64u, 256u, 512u};
    const size_t warmup = 2u;
    const size_t reps = 7u;
    int first = 1;

    printf("{\n  \"language\": \"c99\",\n  \"version\": \"%s\",\n  \"units\": \"us\",\n  \"seed\": 42,\n  \"results\": [\n", algolens_version());

    for (size_t s = 0; s < sizeof(sorts) / sizeof(sorts[0]); s++) {
        for (size_t d = 0; d < 4; d++) {
            for (size_t z = 0; z < 3; z++) {
                size_t n = sort_sizes[z];
                int *base = (int *)malloc(n * sizeof(int));
                int *work = (int *)malloc(n * sizeof(int));
                double samples[7];
                fill_distribution(base, n, dists[d]);

                for (size_t w = 0; w < warmup; w++) {
                    memcpy(work, base, n * sizeof(int));
                    sorts[s].fn(work, n);
                }
                for (size_t r = 0; r < reps; r++) {
                    memcpy(work, base, n * sizeof(int));
                    double t0 = now_us();
                    sorts[s].fn(work, n);
                    double t1 = now_us();
                    samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
                }
                print_stats_json(sorts[s].id, "sorting", dists[d], n, samples, reps, first);
                first = 0;
                free(base);
                free(work);
            }
        }
    }

    /* Searching benchmarks on sorted arrays */
    const size_t search_sizes[] = {1024u, 8192u};
    for (size_t z = 0; z < 2; z++) {
        size_t n = search_sizes[z];
        int *arr = (int *)malloc(n * sizeof(int));
        fill_distribution(arr, n, "sorted");
        int target = arr[(n * 3u) / 4u];
        int out_idx = -1;
        double samples[7];

        for (size_t w = 0; w < warmup; w++) algolens_linear_search(arr, n, target, &out_idx);
        for (size_t r = 0; r < reps; r++) {
            double t0 = now_us();
            algolens_linear_search(arr, n, target, &out_idx);
            double t1 = now_us();
            samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
        }
        print_stats_json("linear-search", "searching", "sorted", n, samples, reps, first);

        for (size_t w = 0; w < warmup; w++) algolens_binary_search_iterative(arr, n, target, &out_idx);
        for (size_t r = 0; r < reps; r++) {
            double t0 = now_us();
            algolens_binary_search_iterative(arr, n, target, &out_idx);
            double t1 = now_us();
            samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
        }
        print_stats_json("binary-search-iterative", "searching", "sorted", n, samples, reps, 0);

        for (size_t w = 0; w < warmup; w++) algolens_lower_bound(arr, n, target, &out_idx);
        for (size_t r = 0; r < reps; r++) {
            double t0 = now_us();
            algolens_lower_bound(arr, n, target, &out_idx);
            double t1 = now_us();
            samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
        }
        print_stats_json("lower-bound", "searching", "sorted", n, samples, reps, 0);
        free(arr);
    }

    /* Two-pointer benchmarks */
    {
        size_t n = 1024u;
        int *arr = (int *)malloc(n * sizeof(int));
        fill_distribution(arr, n, "random");
        double samples[7];
        long long area = 0;
        int bl = -1, br = -1;
        for (size_t w = 0; w < warmup; w++) algolens_container_with_most_water(arr, n, &area, &bl, &br);
        for (size_t r = 0; r < reps; r++) {
            double t0 = now_us();
            algolens_container_with_most_water(arr, n, &area, &bl, &br);
            double t1 = now_us();
            samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
        }
        print_stats_json("container-with-most-water", "two-pointers", "random", n, samples, reps, 0);

        long long water = 0;
        for (size_t w = 0; w < warmup; w++) algolens_trapping_rain_water(arr, n, &water);
        for (size_t r = 0; r < reps; r++) {
            double t0 = now_us();
            algolens_trapping_rain_water(arr, n, &water);
            double t1 = now_us();
            samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
        }
        print_stats_json("trapping-rain-water", "two-pointers", "random", n, samples, reps, 0);
        free(arr);
    }

    {
        size_t n = 128u;
        int *arr = (int *)malloc(n * sizeof(int));
        fill_distribution(arr, n, "random");
        double samples[7];
        for (size_t w = 0; w < warmup; w++) {
            algolens_tuples3_t out;
            algolens_three_sum(arr, n, 1500LL, &out);
            algolens_tuples3_free(&out);
        }
        for (size_t r = 0; r < reps; r++) {
            algolens_tuples3_t out;
            double t0 = now_us();
            algolens_three_sum(arr, n, 1500LL, &out);
            double t1 = now_us();
            algolens_tuples3_free(&out);
            samples[r] = (t1 >= t0) ? (t1 - t0) : 0.0;
        }
        print_stats_json("three-sum", "two-pointers", "random", n, samples, reps, 0);
        free(arr);
    }

    printf("\n  ]\n}\n");
    return 0;
}
