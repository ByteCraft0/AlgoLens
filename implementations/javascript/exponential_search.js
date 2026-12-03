export function exponentialSearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;
    if (arr[0] === target) return 0;

    let bound = 1;
    while (bound < n && arr[bound] < target) {
        bound *= 2;
    }

    let low = Math.floor(bound / 2);
    let high = Math.min(bound, n - 1);
    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}
