#include <algorithm>
#include <cmath>
#include <vector>

struct BlockIndexEntry {
    int start;
    int end;
    int maxVal;
};

int blockSearch(const std::vector<int>& arr, int target, int blockSize = 0) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int bSize = blockSize >= 1 ? blockSize : std::max(1, static_cast<int>(std::sqrt(n)));
    int numBlocks = (n + bSize - 1) / bSize;

    std::vector<BlockIndexEntry> indexTable(numBlocks);
    for (int b = 0; b < numBlocks; b++) {
        int start = b * bSize;
        int end = std::min(start + bSize - 1, n - 1);
        indexTable[b] = {start, end, arr[end]};
    }

    int targetBlock = -1;
    for (int b = 0; b < numBlocks; b++) {
        if (target <= indexTable[b].maxVal) {
            targetBlock = b;
            break;
        }
    }
    if (targetBlock == -1) return -1;

    for (int i = indexTable[targetBlock].start; i <= indexTable[targetBlock].end; i++) {
        if (arr[i] == target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}
