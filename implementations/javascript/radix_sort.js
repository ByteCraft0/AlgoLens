export function radixSort(arr, base = 10) {
    if (arr.length <= 1) return arr;
    const maxVal = Math.max(...arr);
    for (let exp = 1; Math.floor(maxVal / exp) > 0; exp *= base) {
        const count = new Array(base).fill(0);
        const output = new Array(arr.length).fill(0);
        for (let i = 0; i < arr.length; i++) {
            count[Math.floor(arr[i] / exp) % base]++;
        }
        for (let d = 1; d < base; d++) count[d] += count[d - 1];
        for (let i = arr.length - 1; i >= 0; i--) {
            const digit = Math.floor(arr[i] / exp) % base;
            output[count[digit] - 1] = arr[i];
            count[digit]--;
        }
        for (let i = 0; i < arr.length; i++) arr[i] = output[i];
    }
    return arr;
}
