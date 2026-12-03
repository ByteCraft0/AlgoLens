#include <algorithm>
#include <vector>

void pigeonholeSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minVal = *std::min_element(arr.begin(), arr.end());
    int maxVal = *std::max_element(arr.begin(), arr.end());
    int range = maxVal - minVal + 1;

    std::vector<std::vector<int>> holes(range);
    for (int x : arr) holes[x - minVal].push_back(x);

    int idx = 0;
    for (const auto& hole : holes) {
        for (int v : hole) arr[idx++] = v;
    }
}
