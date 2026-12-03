export function combSort(arr) {
    const n = arr.length;
    let gap = n;
    let swapped = true;
    while (gap !== 1 || swapped) {
        gap = Math.floor((gap * 10) / 13);
        if (gap < 1) gap = 1;
        swapped = false;
        for (let i = 0; i + gap < n; i++) {
            if (arr[i] > arr[i + gap]) {
                [arr[i], arr[i + gap]] = [arr[i + gap], arr[i]];
                swapped = true;
            }
        }
    }
    return arr;
}
