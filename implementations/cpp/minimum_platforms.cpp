#include <algorithm>
#include <vector>

int minimumPlatforms(std::vector<int> arrivals, std::vector<int> departures) {
    std::sort(arrivals.begin(), arrivals.end());
    std::sort(departures.begin(), departures.end());
    std::size_t i = 0, j = 0;
    int active = 0, best = 0;
    while (i < arrivals.size() && j < departures.size()) {
        if (arrivals[i] <= departures[j]) { active++; best = std::max(best, active); i++; }
        else { active--; j++; }
    }
    return best;
}
