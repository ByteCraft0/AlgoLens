#include <vector>

int removeElement(std::vector<int>& arr, int targetVal) {
    int write = 0;
    for (int read = 0; read < static_cast<int>(arr.size()); read++) {
        if (arr[read] != targetVal) {
            arr[write] = arr[read];
            write++;
        }
    }
    return write;
}
