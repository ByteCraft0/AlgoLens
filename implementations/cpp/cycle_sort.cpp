#include <vector>

void cycleSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int cycleStart = 0; cycleStart <= n - 2; cycleStart++) {
        int item = arr[cycleStart];
        int pos = cycleStart;
        for (int i = cycleStart + 1; i < n; i++) {
            if (arr[i] < item) pos++;
        }
        if (pos == cycleStart) continue;
        while (item == arr[pos]) pos++;
        if (pos != cycleStart) {
            int temp = item; item = arr[pos]; arr[pos] = temp;
        }
        while (pos != cycleStart) {
            pos = cycleStart;
            for (int i = cycleStart + 1; i < n; i++) {
                if (arr[i] < item) pos++;
            }
            while (item == arr[pos]) pos++;
            if (item != arr[pos]) {
                int temp = item; item = arr[pos]; arr[pos] = temp;
            }
        }
    }
}
