export function pancakeSort(arr) {
    function flip(k) {
        let left = 0, right = k;
        while (left < right) {
            [arr[left], arr[right]] = [arr[right], arr[left]];
            left++; right--;
        }
    }
    for (let currSize = arr.length; currSize > 1; currSize--) {
        let maxIdx = 0;
        for (let i = 1; i < currSize; i++) if (arr[i] > arr[maxIdx]) maxIdx = i;
        if (maxIdx !== currSize - 1) {
            if (maxIdx > 0) flip(maxIdx);
            flip(currSize - 1);
        }
    }
    return arr;
}
