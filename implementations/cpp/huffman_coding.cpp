#include <cstdint>
#include <functional>
#include <queue>
#include <vector>

std::int64_t huffmanWeightedPathLength(const std::vector<int>& freqs) {
    if (freqs.empty()) return 0;
    if (freqs.size() == 1) return freqs[0];
    std::priority_queue<std::int64_t, std::vector<std::int64_t>, std::greater<std::int64_t>> pq;
    for (int f : freqs) pq.push(f);
    std::int64_t total = 0;
    while (pq.size() > 1) {
        std::int64_t a = pq.top(); pq.pop();
        std::int64_t b = pq.top(); pq.pop();
        std::int64_t m = a + b;
        total += m;
        pq.push(m);
    }
    return total;
}
