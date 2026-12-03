#include <vector>

std::vector<long long> sortedSquares(const std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    std::vector<long long> out(n);
    int left = 0;
    int right = n - 1;
    int writePos = n - 1;
    while (left <= right) {
        long long lSq = static_cast<long long>(arr[left]) * arr[left];
        long long rSq = static_cast<long long>(arr[right]) * arr[right];
        if (lSq > rSq) {
            out[writePos--] = lSq;
            left++;
        } else {
            out[writePos--] = rSq;
            right--;
        }
    }
    return out;
}
