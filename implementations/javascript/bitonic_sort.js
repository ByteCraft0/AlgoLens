export function bitonicSort(arr) {
    const n = arr.length;
    if (n <= 1) return arr;
    function cas(i, j, dir) {
        if ((dir && arr[i] > arr[j]) || (!dir && arr[i] < arr[j])) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
    function merge(low, cnt, dir) {
        if (cnt > 1) {
            const k = cnt >> 1;
            for (let i = low; i < low + k; i++) cas(i, i + k, dir);
            merge(low, k, dir);
            merge(low + k, k, dir);
        }
    }
    function sortRange(low, cnt, dir) {
        if (cnt > 1) {
            const k = cnt >> 1;
            sortRange(low, k, true);
            sortRange(low + k, k, false);
            merge(low, cnt, dir);
        }
    }
    sortRange(0, n, true);
    return arr;
}
