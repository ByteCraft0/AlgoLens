#include <algorithm>
#include <vector>

struct TimRun { int start; int len; };

int computeMinRun(int n) {
    int r = 0;
    while (n >= 6) { r |= (n & 1); n >>= 1; }
    return n + r;
}

void insertionSortRange(std::vector<int>& arr, int lo, int start, int hi) {
    for (int i = start; i <= hi; i++) {
        int key = arr[i], j = i - 1;
        while (j >= lo && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
        arr[j + 1] = key;
    }
}

void mergeRuns(std::vector<int>& arr, int s1, int l1, int l2) {
    std::vector<int> left(arr.begin() + s1, arr.begin() + s1 + l1);
    int i = 0, j = s1 + l1, end2 = j + l2, k = s1;
    while (i < l1 && j < end2) arr[k++] = (left[i] <= arr[j]) ? left[i++] : arr[j++];
    while (i < l1) arr[k++] = left[i++];
}

void timSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minRun = computeMinRun(n);
    std::vector<TimRun> stack;
    for (int lo = 0; lo < n; ) {
        int hi = lo + 1;
        if (hi < n && arr[hi] < arr[lo]) {
            while (hi < n && arr[hi] < arr[hi - 1]) hi++;
            std::reverse(arr.begin() + lo, arr.begin() + hi);
        } else {
            while (hi < n && arr[hi] >= arr[hi - 1]) hi++;
        }
        int runLen = hi - lo;
        int targetLen = std::min(minRun, n - lo);
        if (runLen < targetLen) {
            insertionSortRange(arr, lo, lo + runLen, lo + targetLen - 1);
            runLen = targetLen;
        }
        stack.push_back({lo, runLen});
        lo += runLen;
        while (stack.size() > 1) {
            int k = static_cast<int>(stack.size()) - 2;
            if ((k > 0 && stack[k - 1].len <= stack[k].len + stack[k + 1].len) ||
                stack[k].len <= stack[k + 1].len) {
                if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
                mergeRuns(arr, stack[k].start, stack[k].len, stack[k + 1].len);
                stack[k].len += stack[k + 1].len;
                stack.erase(stack.begin() + k + 1);
            } else break;
        }
    }
    while (stack.size() > 1) {
        int k = static_cast<int>(stack.size()) - 2;
        if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
        mergeRuns(arr, stack[k].start, stack[k].len, stack[k + 1].len);
        stack[k].len += stack[k + 1].len;
        stack.erase(stack.begin() + k + 1);
    }
}
