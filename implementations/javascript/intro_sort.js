export function introSort(arr) {
    const n = arr.length;
    if (n <= 1) return arr;
    const depthLimit = 2 * Math.floor(Math.log2(n));

    function insertionSortRange(low, high) {
        for (let i = low + 1; i <= high; i++) {
            const key = arr[i]; let j = i - 1;
            while (j >= low && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
            arr[j + 1] = key;
        }
    }

    function heapify(offset, heapSize, i) {
        let largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < heapSize && arr[offset + l] > arr[offset + largest]) largest = l;
        if (r < heapSize && arr[offset + r] > arr[offset + largest]) largest = r;
        if (largest !== i) {
            [arr[offset + i], arr[offset + largest]] = [arr[offset + largest], arr[offset + i]];
            heapify(offset, heapSize, largest);
        }
    }

    function heapSortRange(low, high) {
        const len = high - low + 1;
        for (let i = Math.floor(len / 2) - 1; i >= 0; i--) heapify(low, len, i);
        for (let i = len - 1; i > 0; i--) {
            [arr[low], arr[low + i]] = [arr[low + i], arr[low]];
            heapify(low, i, 0);
        }
    }

    function util(low, high, limit) {
        if (low >= high) return;
        if (high - low + 1 <= 4) { insertionSortRange(low, high); return; }
        if (limit === 0) { heapSortRange(low, high); return; }
        const pivot = arr[high]; let i = low - 1;
        for (let j = low; j < high; j++) if (arr[j] <= pivot) { i++; [arr[i], arr[j]] = [arr[j], arr[i]]; }
        [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
        const pi = i + 1;
        util(low, pi - 1, limit - 1);
        util(pi + 1, high, limit - 1);
    }
    util(0, n - 1, depthLimit);
    return arr;
}
