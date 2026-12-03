export function pigeonholeSort(arr) {
    if (arr.length <= 1) return arr;
    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const range = maxVal - minVal + 1;
    const holes = Array.from({ length: range }, () => []);

    for (const x of arr) holes[x - minVal].push(x);

    let idx = 0;
    for (const hole of holes) {
        for (const v of hole) arr[idx++] = v;
    }
    return arr;
}
