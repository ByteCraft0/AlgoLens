#include "algolens/algolens.hpp"
#include <iostream>
#include <stdexcept>
#include <vector>

int main() {
    // 1. Sorting
    std::vector<int> arr = {38, 27, 43, 3, 9, 82, 10};
    algolens::sorting::merge_sort(arr);
    std::cout << "Sorted:";
    for (int x : arr) std::cout << ' ' << x;
    std::cout << '\n';

    // 2. Searching & 3. Insertion boundary
    int idx = algolens::searching::binary_search_iterative(arr, 27);
    int lb = algolens::searching::lower_bound(arr, 28);
    std::cout << "binary_search(27)=" << idx << ", lower_bound(28)=" << lb << '\n';

    // 4. Two-pointer compaction + RAII output container
    std::vector<int> comp = {1, 1, 2, 2, 5, 5, 9};
    int k = algolens::two_pointers::remove_duplicates_sorted_array(comp);
    auto triplets = algolens::two_pointers::three_sum({-1, 0, 1, 2, -1, -4}, 0);
    std::cout << "compacted_len=" << k << ", three_sum_count=" << triplets.size() << '\n';

    // 5. Invalid input handling
    try {
        std::vector<int> bad_dnf = {0, 3, 1};
        algolens::two_pointers::dutch_national_flag(bad_dnf);
    } catch (const std::invalid_argument& ex) {
        std::cout << "Caught expected error: " << ex.what() << '\n';
    }
    return 0;
}
