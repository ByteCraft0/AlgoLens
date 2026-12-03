function binarySearchRange(arr, low, high, target) {
    if (low > high) {
        return -1;
    }
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
        return mid;
    }
    if (arr[mid] < target) {
        return binarySearchRange(arr, mid + 1, high, target);
    }
    return binarySearchRange(arr, low, mid - 1, target);
}

export function binarySearchRecursive(arr, target) {
    if (arr.length === 0) return -1;
    return binarySearchRange(arr, 0, arr.length - 1, target);
}
