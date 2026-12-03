export function threeWayQuickSort(arr, low = 0, high = arr.length - 1) {
    if (low >= high) return arr;
    const pivot = arr[low];
    let lt = low, gt = high, i = low + 1;
    while (i <= gt) {
        if (arr[i] < pivot) {
            [arr[lt], arr[i]] = [arr[i], arr[lt]];
            lt++; i++;
        } else if (arr[i] > pivot) {
            [arr[i], arr[gt]] = [arr[gt], arr[i]];
            gt--;
        } else {
            i++;
        }
    }
    threeWayQuickSort(arr, low, lt - 1);
    threeWayQuickSort(arr, gt + 1, high);
    return arr;
}
