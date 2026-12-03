export function countingSort(arr) {
    if (arr.length <= 1) return arr;
    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const range = maxVal - minVal + 1;
    const count = new Array(range).fill(0);
    const output = new Array(arr.length).fill(0);

    for (let i = 0; i < arr.length; i++) count[arr[i] - minVal]++;
    for (let i = 1; i < range; i++) count[i] += count[i - 1];
    for (let i = arr.length - 1; i >= 0; i--) {
        const key = arr[i] - minVal;
        output[count[key] - 1] = arr[i];
        count[key]--;
    }
    for (let i = 0; i < arr.length; i++) arr[i] = output[i];
    return arr;
}
