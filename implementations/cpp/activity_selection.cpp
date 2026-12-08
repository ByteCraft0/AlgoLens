#include <algorithm>
#include <utility>
#include <vector>

int activitySelection(std::vector<std::pair<int, int>> activities) {
    if (activities.empty()) return 0;
    std::sort(activities.begin(), activities.end(), [](const auto& a, const auto& b) {
        return a.second != b.second ? a.second < b.second : a.first < b.first;
    });
    int count = 1, lastFinish = activities[0].second;
    for (std::size_t i = 1; i < activities.size(); ++i) {
        if (activities[i].first >= lastFinish) {
            count++;
            lastFinish = activities[i].second;
        }
    }
    return count;
}
