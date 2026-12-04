#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#endif

#include "algolens/algolens.hpp"
#include <algorithm>
#include <chrono>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <string>
#include <vector>

struct high_res_clock {
    using duration = std::chrono::duration<double, std::micro>;
    static duration now_us() {
#if defined(_WIN32)
        static LARGE_INTEGER freq;
        static bool inited = false;
        if (!inited) {
            QueryPerformanceFrequency(&freq);
            inited = true;
        }
        LARGE_INTEGER c;
        QueryPerformanceCounter(&c);
        return duration((static_cast<double>(c.QuadPart) * 1000000.0) / static_cast<double>(freq.QuadPart));
#else
        return std::chrono::duration_cast<duration>(std::chrono::steady_clock::now().time_since_epoch());
#endif
    }
};

static std::vector<int> make_distribution(size_t n, const std::string& dist) {
    std::vector<int> out(n);
    std::uint32_t rng = 42u;
    auto next = [&]() {
        rng = rng * 1664525u + 1013904223u;
        return rng;
    };
    if (dist == "sorted") {
        for (size_t i = 0; i < n; i++) out[i] = static_cast<int>(i);
    } else if (dist == "reverse") {
        for (size_t i = 0; i < n; i++) out[i] = static_cast<int>(n - i);
    } else if (dist == "duplicates") {
        for (size_t i = 0; i < n; i++) out[i] = static_cast<int>(next() % 16u);
    } else {
        for (size_t i = 0; i < n; i++) out[i] = static_cast<int>(next() % 10000u);
    }
    return out;
}

static void emit_json(
    const std::string& id,
    const std::string& cat,
    const std::string& dist,
    size_t n,
    std::vector<double>& samples,
    bool& first
) {
    std::sort(samples.begin(), samples.end());
    if (!first) std::cout << ",\n";
    first = false;
    std::cout << std::fixed << std::setprecision(3)
              << "    {\"id\":\"" << id << "\",\"category\":\"" << cat
              << "\",\"distribution\":\"" << dist << "\",\"n\":" << n
              << ",\"warmup\":2,\"reps\":" << samples.size()
              << ",\"min_us\":" << samples.front()
              << ",\"median_us\":" << samples[samples.size() / 2]
              << ",\"max_us\":" << samples.back() << "}";
}

int main() {
    using namespace algolens;

    struct SortBench { const char* id; void (*fn)(std::vector<int>&); };
    const SortBench sorts[] = {
        {"bubble-sort", sorting::bubble_sort},
        {"insertion-sort", sorting::insertion_sort},
        {"merge-sort", sorting::merge_sort},
        {"quick-sort-lomuto", sorting::quick_sort_lomuto},
        {"heap-sort", sorting::heap_sort},
        {"tim-sort", sorting::tim_sort},
        {"counting-sort", sorting::counting_sort}
    };
    const char* dists[] = {"random", "sorted", "reverse", "duplicates"};
    const size_t sort_sizes[] = {64u, 256u, 512u};
    const size_t warmup = 2u;
    const size_t reps = 7u;
    bool first = true;
    volatile int sort_sink = 0;

    std::cout << "{\n  \"language\": \"cpp17\",\n  \"version\": \"" << algolens::version()
              << "\",\n  \"units\": \"us\",\n  \"seed\": 42,\n  \"results\": [\n";

    for (const auto& s : sorts) {
        for (const char* dist : dists) {
            for (size_t n : sort_sizes) {
                std::vector<int> base = make_distribution(n, dist);
                std::vector<double> samples(reps);
                for (size_t w = 0; w < warmup; w++) {
                    std::vector<int> work = base;
                    s.fn(work);
                    sort_sink = work[0];
                }
                for (size_t r = 0; r < reps; r++) {
                    std::vector<int> work = base;
                    auto t0 = high_res_clock::now_us();
                    s.fn(work);
                    auto t1 = high_res_clock::now_us();
                    sort_sink = work[0];
                    samples[r] = (t1 - t0).count();
                }
                emit_json(s.id, "sorting", dist, n, samples, first);
            }
        }
    }
    (void)sort_sink;

    const size_t search_sizes[] = {1024u, 8192u};
    for (size_t n : search_sizes) {
        std::vector<int> arr = make_distribution(n, "sorted");
        int target = arr[(n * 3u) / 4u];
        volatile int sink = 0;
        std::vector<double> samples(reps);

        auto bench_search = [&](const char* id, int (*fn)(const std::vector<int>&, int)) {
            for (size_t w = 0; w < warmup; w++) sink = fn(arr, target);
            for (size_t r = 0; r < reps; r++) {
                auto t0 = high_res_clock::now_us();
                sink = fn(arr, target);
                auto t1 = high_res_clock::now_us();
                samples[r] = (t1 - t0).count();
            }
            emit_json(id, "searching", "sorted", n, samples, first);
        };
        bench_search("linear-search", searching::linear_search);
        bench_search("binary-search-iterative", searching::binary_search_iterative);
        bench_search("lower-bound", searching::lower_bound);
        (void)sink;
    }

    {
        std::vector<int> arr = make_distribution(1024u, "random");
        std::vector<double> samples(reps);
        volatile long long sink = 0;
        for (size_t w = 0; w < warmup; w++) sink = two_pointers::container_with_most_water(arr);
        for (size_t r = 0; r < reps; r++) {
            auto t0 = high_res_clock::now_us();
            sink = two_pointers::container_with_most_water(arr);
            auto t1 = high_res_clock::now_us();
            samples[r] = (t1 - t0).count();
        }
        emit_json("container-with-most-water", "two-pointers", "random", 1024u, samples, first);

        for (size_t w = 0; w < warmup; w++) sink = two_pointers::trapping_rain_water(arr);
        for (size_t r = 0; r < reps; r++) {
            auto t0 = high_res_clock::now_us();
            sink = two_pointers::trapping_rain_water(arr);
            auto t1 = high_res_clock::now_us();
            samples[r] = (t1 - t0).count();
        }
        emit_json("trapping-rain-water", "two-pointers", "random", 1024u, samples, first);
        (void)sink;
    }

    {
        std::vector<int> arr = make_distribution(128u, "random");
        std::vector<double> samples(reps);
        volatile size_t sink = 0;
        for (size_t w = 0; w < warmup; w++) sink = two_pointers::three_sum(arr, 1500LL).size();
        for (size_t r = 0; r < reps; r++) {
            auto t0 = high_res_clock::now_us();
            auto res = two_pointers::three_sum(arr, 1500LL);
            auto t1 = high_res_clock::now_us();
            sink = res.size();
            samples[r] = (t1 - t0).count();
        }
        (void)sink;
        emit_json("three-sum", "two-pointers", "random", 128u, samples, first);
    }

    std::cout << "\n  ]\n}\n";
    return 0;
}
