#include <algorithm>
#include <vector>

void countingSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minVal = *std::min_element(arr.begin(), arr.end());
    int maxVal = *std::max_element(arr.begin(), arr.end());
    int range = maxVal - minVal + 1;

    std::vector<int> count(range, 0);
    std::vector<int> output(n, 0);

    for (int i = 0; i < n; i++) count[arr[i] - minVal]++;
    for (int i = 1; i < range; i++) count[i] += count[i - 1];
    for (int i = n - 1; i >= 0; i--) {
        int key = arr[i] - minVal;
        output[count[key] - 1] = arr[i];
        count[key]--;
    }
    for (int i = 0; i < n; i++) arr[i] = output[i];
}
