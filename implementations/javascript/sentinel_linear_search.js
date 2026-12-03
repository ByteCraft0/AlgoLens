export function sentinelLinearSearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;
    const last = arr[n - 1];
    arr[n - 1] = target;
    let i = 0;
    while (arr[i] !== target) {
        i++;
    }
    arr[n - 1] = last;
    if (i < n - 1 || arr[n - 1] === target) {
        return i;
    }
    return -1;
}
