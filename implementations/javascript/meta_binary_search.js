export function metaBinarySearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;

    let lg = 0;
    let temp = n - 1;
    while (temp > 0) {
        lg++;
        temp >>= 1;
    }
    if (lg === 0) lg = 1;

    let pos = 0;
    for (let bit = lg - 1; bit >= 0; bit--) {
        if (arr[pos] === target) return pos;
        const newPos = pos | (1 << bit);
        if (newPos < n && arr[newPos] <= target) {
            pos = newPos;
        }
    }
    return arr[pos] === target ? pos : -1;
}
