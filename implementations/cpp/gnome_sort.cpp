#include <utility>
#include <vector>

void gnomeSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    int index = 0;
    while (index < n) {
        if (index == 0 || arr[index] >= arr[index - 1]) {
            index++;
        } else {
            std::swap(arr[index], arr[index - 1]);
            index--;
        }
    }
}
