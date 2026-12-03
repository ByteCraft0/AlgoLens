#include <algorithm>
#include <vector>

void countingPassByDigit(std::vector<int>& arr, long long exp, int base) {
    int n = static_cast<int>(arr.size());
    std::vector<int> count(base, 0);
    std::vector<int> output(n, 0);

    for (int i = 0; i < n; i++) count[(arr[i] / exp) % base]++;
    for (int d = 1; d < base; d++) count[d] += count[d - 1];
    for (int i = n - 1; i >= 0; i--) {
        int digit = static_cast<int>((arr[i] / exp) % base);
        output[count[digit] - 1] = arr[i];
        count[digit]--;
    }
    arr = std::move(output);
}

void radixSort(std::vector<int>& arr) {
    if (arr.size() <= 1) return;
    int maxVal = *std::max_element(arr.begin(), arr.end());
    const int base = 10;
    for (long long exp = 1; maxVal / exp > 0; exp *= base) {
        countingPassByDigit(arr, exp, base);
    }
}
