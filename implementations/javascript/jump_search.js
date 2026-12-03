export function jumpSearch(arr, target, blockSize = 0) {
    const n = arr.length;
    if (n === 0) return -1;
    const stride = blockSize >= 1 ? blockSize : Math.max(1, Math.floor(Math.sqrt(n)));
    let step = stride;
    let prev = 0;

    while (arr[Math.min(step, n) - 1] < target) {
        prev = step;
        step += stride;
        if (prev >= n) return -1;
    }

    const limit = Math.min(step, n);
    for (let i = prev; i < limit; i++) {
        if (arr[i] === target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}
