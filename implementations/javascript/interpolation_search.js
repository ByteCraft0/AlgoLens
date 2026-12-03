export function interpolationSearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;

    while (low <= high && target >= arr[low] && target <= arr[high]) {
        if (arr[low] === arr[high]) {
            return arr[low] === target ? low : -1;
        }
        const ratio = (target - arr[low]) / (arr[high] - arr[low]);
        let pos = low + Math.floor(ratio * (high - low));
        pos = Math.max(low, Math.min(high, pos));

        if (arr[pos] === target) return pos;
        if (arr[pos] < target) low = pos + 1;
        else high = pos - 1;
    }
    return -1;
}
