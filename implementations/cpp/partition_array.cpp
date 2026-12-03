#include <utility>
#include <vector>

int partitionArray(std::vector<int>& arr, int pivot) {
    int boundary = 0;
    for (int scan = 0; scan < static_cast<int>(arr.size()); scan++) {
        if (arr[scan] < pivot) {
            if (boundary != scan) {
                std::swap(arr[boundary], arr[scan]);
            }
            boundary++;
        }
    }
    return boundary;
}
