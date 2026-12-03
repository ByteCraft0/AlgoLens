export function sortedSquares(arr) {
    const n = arr.length;
    const out = new Array(n);
    let left = 0;
    let right = n - 1;
    let writePos = n - 1;
    while (left <= right) {
        const lSq = arr[left] * arr[left];
        const rSq = arr[right] * arr[right];
        if (lSq > rSq) {
            out[writePos--] = lSq;
            left++;
        } else {
            out[writePos--] = rSq;
            right--;
        }
    }
    return out;
}
