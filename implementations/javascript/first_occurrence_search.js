export function firstOccurrenceSearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;
    let candidate = -1;

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) {
            candidate = mid;
            high = mid - 1;
        } else if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return candidate;
}
