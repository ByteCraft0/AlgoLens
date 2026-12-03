#include <utility>
#include <vector>

void threeWayQuickSort(std::vector<int>& arr, int low, int high) {
    if (low >= high) return;
    int pivot = arr[low], lt = low, gt = high, i = low + 1;
    while (i <= gt) {
        if (arr[i] < pivot) std::swap(arr[lt++], arr[i++]);
        else if (arr[i] > pivot) std::swap(arr[i], arr[gt--]);
        else i++;
    }
    threeWayQuickSort(arr, low, lt - 1);
    threeWayQuickSort(arr, gt + 1, high);
}
