export function removeElement(arr, targetVal) {
    let write = 0;
    for (let read = 0; read < arr.length; read++) {
        if (arr[read] !== targetVal) {
            arr[write] = arr[read];
            write++;
        }
    }
    return write;
}
