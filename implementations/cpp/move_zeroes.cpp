#include <vector>

void moveZeroes(std::vector<int>& arr) {
    int write = 0;
    for (int read = 0; read < static_cast<int>(arr.size()); read++) {
        if (arr[read] != 0) {
            arr[write] = arr[read];
            write++;
        }
    }
    while (write < static_cast<int>(arr.size())) {
        arr[write] = 0;
        write++;
    }
}
