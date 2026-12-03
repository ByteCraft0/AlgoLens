export function bucketSort(arr, bucketCount = 5) {
    if (arr.length <= 1) return arr;
    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    if (minVal === maxVal) return arr;

    const buckets = Array.from({ length: bucketCount }, () => []);
    const span = maxVal - minVal;
    for (const x of arr) {
        const b = Math.floor(((x - minVal) * (bucketCount - 1)) / span);
        buckets[b].push(x);
    }

    let k = 0;
    for (const bucket of buckets) {
        for (let i = 1; i < bucket.length; i++) {
            const key = bucket[i];
            let j = i - 1;
            while (j >= 0 && bucket[j] > key) {
                bucket[j + 1] = bucket[j];
                j--;
            }
            bucket[j + 1] = key;
        }
        for (const v of bucket) arr[k++] = v;
    }
    return arr;
}
