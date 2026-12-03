export function uniformBinarySearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;

    const delta = [];
    let power = 1;
    for (;;) {
        const d = Math.floor((n + power) / (power * 2));
        delta.push(d);
        if (d === 0) break;
        power *= 2;
    }

    let i = delta[0] - 1;
    let k = 1;
    while (k < delta.length) {
        if (i < 0) {
            if (delta[k] === 0) return -1;
            i += delta[k++];
        } else if (i >= n) {
            if (delta[k] === 0) return -1;
            i -= delta[k++];
        } else if (arr[i] === target) {
            return i;
        } else if (delta[k] === 0) {
            return -1;
        } else if (arr[i] < target) {
            i += delta[k++];
        } else {
            i -= delta[k++];
        }
    }
    return -1;
}
