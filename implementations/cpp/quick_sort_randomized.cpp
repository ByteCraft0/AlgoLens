#include <random>
#include <utility>
#include <vector>

int partitionLomuto(std::vector<int>& arr, int low, int high) {
    int pivot = arr[high], i = low - 1;
    for (int j = low; j < high; j++) {
        if (arr[j] <= pivot) std::swap(arr[++i], arr[j]);
    }
    std::swap(arr[i + 1], arr[high]);
    return i + 1;
}

void randomizedQuickSort(std::vector<int>& arr, int low, int high, std::mt19937& rng) {
    if (low < high) {
        std::uniform_int_distribution<int> dist(low, high);
        std::swap(arr[dist(rng)], arr[high]);
        int pi = partitionLomuto(arr, low, high);
        randomizedQuickSort(arr, low, pi - 1, rng);
        randomizedQuickSort(arr, pi + 1, high, rng);
    }
}
