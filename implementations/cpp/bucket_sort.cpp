#include <algorithm>
#include <vector>

void bucketSort(std::vector<int>& arr, int bucketCount = 5) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minVal = *std::min_element(arr.begin(), arr.end());
    int maxVal = *std::max_element(arr.begin(), arr.end());
    if (minVal == maxVal) return;

    std::vector<std::vector<int>> buckets(bucketCount);
    long long span = static_cast<long long>(maxVal) - minVal;
    for (int x : arr) {
        int b = static_cast<int>(((static_cast<long long>(x) - minVal) * (bucketCount - 1)) / span);
        buckets[b].push_back(x);
    }

    int k = 0;
    for (auto& bucket : buckets) {
        for (size_t i = 1; i < bucket.size(); i++) {
            int key = bucket[i], j = static_cast<int>(i) - 1;
            while (j >= 0 && bucket[j] > key) {
                bucket[j + 1] = bucket[j];
                j--;
            }
            bucket[j + 1] = key;
        }
        for (int v : bucket) arr[k++] = v;
    }
}
