function swap(arr, i, j) {
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
}

function partition(arr, low, high) {
    const pivot = arr[low]; // Canonical ascending (< / >); descending uses (> / <)
    let i = low - 1;
    let j = high + 1;

    for (;;) {
        do {
            i++;
        } while (arr[i] < pivot);

        do {
            j--;
        } while (arr[j] > pivot);

        if (i >= j) {
            return j;
        }

        swap(arr, i, j);
    }
}

export function quickSort(arr, low, high) {
    if (low < high) {
        const pi = partition(arr, low, high);

        quickSort(arr, low, pi);
        quickSort(arr, pi + 1, high);
    }
}

const arr = [38, 27, 43, 3, 9, 82, 10];
quickSort(arr, 0, arr.length - 1);
