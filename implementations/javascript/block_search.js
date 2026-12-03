export function blockSearch(arr, target, blockSize = 0) {
    const n = arr.length;
    if (n === 0) return -1;
    const bSize = blockSize >= 1 ? blockSize : Math.max(1, Math.floor(Math.sqrt(n)));
    const indexTable = [];
    for (let start = 0; start < n; start += bSize) {
        const end = Math.min(start + bSize - 1, n - 1);
        indexTable.push({ start, end, maxVal: arr[end] });
    }

    let targetBlock = -1;
    for (let b = 0; b < indexTable.length; b++) {
        if (target <= indexTable[b].maxVal) {
            targetBlock = b;
            break;
        }
    }
    if (targetBlock === -1) return -1;

    const block = indexTable[targetBlock];
    for (let i = block.start; i <= block.end; i++) {
        if (arr[i] === target) return i;
        if (arr[i] > target) return -1;
    }
    return -1;
}
