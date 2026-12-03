export function partitionArray(arr, pivot) {
    let boundary = 0;
    for (let scan = 0; scan < arr.length; scan++) {
        if (arr[scan] < pivot) {
            if (boundary !== scan) {
                [arr[boundary], arr[scan]] = [arr[scan], arr[boundary]];
            }
            boundary++;
        }
    }
    return boundary;
}
