#include <vector>
#include <utility>

void bubbleSort(std::vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false;

        // Last i elements are already in place
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                // Swap adjacent elements
                std::swap(arr[j], arr[j + 1]);
                swapped = true;
            }
        }

        // Stop early if no swaps occurred during this pass
        if (!swapped) {
            break;
        }
    }
}
