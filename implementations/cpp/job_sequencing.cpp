#include <algorithm>
#include <utility>
#include <vector>

int jobSequencing(std::vector<std::pair<int, int>> jobs) {
    if (jobs.empty()) return 0;
    std::sort(jobs.begin(), jobs.end(), [](const auto& a, const auto& b) { return a.second > b.second; });
    int maxD = 0;
    for (const auto& j : jobs) if (j.first > maxD) maxD = j.first;
    maxD = std::min(maxD, static_cast<int>(jobs.size()));
    std::vector<bool> used(maxD, false);
    int profit = 0;
    for (const auto& j : jobs) {
        for (int s = std::min(maxD, j.first) - 1; s >= 0; --s) {
            if (!used[s]) { used[s] = true; profit += j.second; break; }
        }
    }
    return profit;
}
