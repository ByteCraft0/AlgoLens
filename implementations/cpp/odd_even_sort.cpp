#include <utility>
#include <vector>

void oddEvenSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    bool sorted = false;
    while (!sorted) {
        sorted = true;
        for (int i = 1; i <= n - 2; i += 2) {
            if (arr[i] > arr[i + 1]) { std::swap(arr[i], arr[i + 1]); sorted = false; }
        }
        for (int i = 0; i <= n - 2; i += 2) {
            if (arr[i] > arr[i + 1]) { std::swap(arr[i], arr[i + 1]); sorted = false; }
        }
    }
}
