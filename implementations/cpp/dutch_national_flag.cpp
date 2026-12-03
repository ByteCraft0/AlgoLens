#include <utility>
#include <vector>

void dutchNationalFlag(std::vector<int>& arr) {
    int low = 0;
    int mid = 0;
    int high = static_cast<int>(arr.size()) - 1;
    while (mid <= high) {
        if (arr[mid] == 0) {
            std::swap(arr[low], arr[mid]);
            low++;
            mid++;
        } else if (arr[mid] == 1) {
            mid++;
        } else {
            std::swap(arr[mid], arr[high]);
            high--;
        }
    }
}
