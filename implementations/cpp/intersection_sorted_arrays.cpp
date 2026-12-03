#include <cstddef>
#include <vector>

std::vector<int> intersectionSortedArrays(const std::vector<int>& a, const std::vector<int>& b) {
    std::vector<int> out;
    std::size_t i = 0, j = 0;
    while (i < a.size() && j < b.size()) {
        if (a[i] < b[j]) {
            i++;
        } else if (a[i] > b[j]) {
            j++;
        } else {
            out.push_back(a[i]);
            i++;
            j++;
        }
    }
    return out;
}
