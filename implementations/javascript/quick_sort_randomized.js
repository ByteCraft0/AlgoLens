export function randomizedQuickSort(arr, low = 0, high = arr.length - 1, rng = Math.random) {
    if (low < high) {
        const randIdx = low + Math.floor(rng() * (high - low + 1));
        [arr[randIdx], arr[high]] = [arr[high], arr[randIdx]];
        const pivot = arr[high];
        let i = low - 1;
        for (let j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++;
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
        }
        [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
        const pi = i + 1;
        randomizedQuickSort(arr, low, pi - 1, rng);
        randomizedQuickSort(arr, pi + 1, high, rng);
    }
    return arr;
}
