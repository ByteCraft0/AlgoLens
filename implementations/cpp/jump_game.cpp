#include <algorithm>
#include <vector>

bool jumpGameCanReach(const std::vector<int>& nums) {
    int maxReach = 0;
    for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
        if (i > maxReach) return false;
        maxReach = std::max(maxReach, i + nums[i]);
        if (maxReach >= static_cast<int>(nums.size()) - 1) return true;
    }
    return true;
}
