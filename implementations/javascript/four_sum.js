function insertionSortAscending(arr) {
    for (let i = 1; i < arr.length; i++) {
        const key = arr[i];
        let j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

export function fourSum(nums, target = 0) {
    const arr = [...nums];
    insertionSortAscending(arr);
    const res = [];
    for (let i = 0; i < arr.length - 3; i++) {
        if (i > 0 && arr[i] === arr[i - 1]) continue;
        for (let j = i + 1; j < arr.length - 2; j++) {
            if (j > i + 1 && arr[j] === arr[j - 1]) continue;
            let left = j + 1;
            let right = arr.length - 1;
            while (left < right) {
                const sum = arr[i] + arr[j] + arr[left] + arr[right];
                if (sum === target) {
                    res.push([arr[i], arr[j], arr[left], arr[right]]);
                    while (left < right && arr[left] === arr[left + 1]) left++;
                    while (left < right && arr[right] === arr[right - 1]) right--;
                    left++;
                    right--;
                } else if (sum < target) {
                    left++;
                } else {
                    right--;
                }
            }
        }
    }
    return res;
}
