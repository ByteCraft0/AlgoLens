#include <cstddef>
#include <utility>
#include <vector>

void strandSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    std::vector<int> remaining = arr, result;

    while (!remaining.empty()) {
        std::vector<int> strand, nextRemaining;
        strand.push_back(remaining[0]);
        for (std::size_t i = 1; i < remaining.size(); i++) {
            if (remaining[i] >= strand.back()) strand.push_back(remaining[i]);
            else nextRemaining.push_back(remaining[i]);
        }
        remaining = std::move(nextRemaining);

        std::vector<int> merged;
        std::size_t i = 0, j = 0;
        while (i < result.size() && j < strand.size()) {
            if (result[i] <= strand[j]) merged.push_back(result[i++]);
            else merged.push_back(strand[j++]);
        }
        while (i < result.size()) merged.push_back(result[i++]);
        while (j < strand.size()) merged.push_back(strand[j++]);
        result = std::move(merged);
    }
    arr = std::move(result);
}
