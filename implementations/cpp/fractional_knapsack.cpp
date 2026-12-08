#include <algorithm>
#include <utility>
#include <vector>

double fractionalKnapsack(int capacity, std::vector<std::pair<int, int>> items) {
    if (capacity <= 0 || items.empty()) return 0.0;
    std::sort(items.begin(), items.end(), [](const auto& a, const auto& b) {
        return static_cast<long long>(b.second) * a.first < static_cast<long long>(a.second) * b.first;
    });
    int rem = capacity;
    double total = 0.0;
    for (const auto& it : items) {
        if (rem <= 0) break;
        if (it.first <= rem) { total += it.second; rem -= it.first; }
        else { total += it.second * (static_cast<double>(rem) / it.first); rem = 0; }
    }
    return total;
}
