export function gallopingSearch(arr, target, startHint = 0) {
    const n = arr.length;
    if (n === 0) return -1;
    const hint = Math.max(0, Math.min(startHint, n - 1));
    if (arr[hint] === target) return hint;

    let low = 0;
    let high = n - 1;
    if (arr[hint] < target) {
        let prevOffset = 0;
        let offset = 1;
        while (hint + offset < n && arr[hint + offset] < target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = hint + prevOffset + 1;
        high = Math.min(hint + offset, n - 1);
    } else {
        let prevOffset = 0;
        let offset = 1;
        while (hint - offset >= 0 && arr[hint - offset] > target) {
            prevOffset = offset;
            offset *= 2;
        }
        low = Math.max(hint - offset, 0);
        high = hint - prevOffset - 1;
    }

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}
